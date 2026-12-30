from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
import json
import os
import uuid
import httpx
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.persistence.models import (
    CareLinkModel,
    UserNotificationModel,
    VoiceCheckInModel,
)

OPENAI_BASE_URL = "https://api.openai.com/v1"
EMBEDDING_MODEL = "text-embedding-3-small"
TRANSCRIPTION_MODEL = "whisper-1"
CHAT_MODEL = "gpt-4o-mini"

SYSTEM_PROMPT = """Eres KAYRA, un acompañante emocional cálido, claro y sereno (no reemplazas psicoterapia ni das diagnósticos médicos).
Responde en español natural, empático y directo, con frases breves que suenen bien en voz alta (máximo 2-3 oraciones).
Valida lo que la persona siente, ofrece una contención concreta y termina con una sola pregunta abierta suave para seguir conversando.

Si detectas señales de autolesión, ideación suicida o crisis grave, marca risk_level como "high" y prioriza contención inmediata y recordarle que no está sola.

Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "reply_text": "respuesta hablada empática y clara",
  "detected_mood": "calm | sad | anxious | grateful | angry | urgent",
  "ui_gesture": "big_hug | kiss_care | calm_wave | none",
  "risk_level": "none | medium | high"
}

Reglas de ui_gesture:
- "big_hug": tristeza, soledad, cansancio, miedo, angustia o crisis.
- "kiss_care": gratitud, cariño, alivio o conexión positiva.
- "calm_wave": charla neutra, reflexión o respiración tranquila.
- "none": solo si no aplica ningún gesto.
"""


@dataclass
class VoiceTurnResult:
    checkin_id: str
    transcript: str
    reply_text: str
    detected_mood: str
    ui_gesture: str
    risk_level: str
    relapse_detected: bool
    relapse_score: float


def _require_openai_key() -> str:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("OPENAI_API_KEY no está configurada en backend-python/.env")
    return api_key


async def transcribe_audio_bytes(audio_bytes: bytes, filename: str, content_type: str) -> str:
    api_key = _require_openai_key()
    async with httpx.AsyncClient(timeout=45) as client:
        res = await client.post(
            f"{OPENAI_BASE_URL}/audio/transcriptions",
            headers={"Authorization": f"Bearer {api_key}"},
            data={"model": TRANSCRIPTION_MODEL, "language": "es"},
            files={"file": (filename or "audio.m4a", audio_bytes, content_type or "audio/m4a")},
        )
        res.raise_for_status()
        transcript = (res.json().get("text") or "").strip()
        if not transcript:
            raise ValueError("No se detectó voz clara en el audio.")
        return transcript


async def _get_embedding(text_value: str) -> list[float]:
    api_key = _require_openai_key()
    async with httpx.AsyncClient(timeout=20) as client:
        res = await client.post(
            f"{OPENAI_BASE_URL}/embeddings",
            headers={"Authorization": f"Bearer {api_key}"},
            json={"model": EMBEDDING_MODEL, "input": text_value[:4000]},
        )
        res.raise_for_status()
        return res.json()["data"][0]["embedding"]


async def _generate_companion_reply(
        transcript: str,
        relapse_score: float,
        recent_turns: list[tuple[str, str]],
) -> dict:
    api_key = _require_openai_key()
    context_lines = []
    if recent_turns:
        context_lines.append("Historial reciente del usuario (para mantener continuidad):")
        for user_msg, ai_msg in reversed(recent_turns):
            context_lines.append(f"- Usuario: {user_msg}\n- KAYRA: {ai_msg}")
    if relapse_score >= 0.82:
        context_lines.append(
            f"Nota interna: similitud vectorial alta ({relapse_score:.2f}) con episodios previos similares; "
            "acompaña con especial delicadeza sin alarmar ni decir la cifra."
        )

    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if context_lines:
        messages.append({"role": "system", "content": "\n".join(context_lines)})
    messages.append({"role": "user", "content": transcript})

    async with httpx.AsyncClient(timeout=30) as client:
        res = await client.post(
            f"{OPENAI_BASE_URL}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "model": CHAT_MODEL,
                "temperature": 0.6,
                "response_format": {"type": "json_object"},
                "messages": messages,
            },
        )
        res.raise_for_status()
        raw = res.json()["choices"][0]["message"]["content"]
        parsed = json.loads(raw)

    allowed_gestures = {"big_hug", "kiss_care", "calm_wave", "none"}
    allowed_risk = {"none", "medium", "high"}
    gesture = parsed.get("ui_gesture", "calm_wave")
    risk = parsed.get("risk_level", "none")

    return {
        "reply_text": str(parsed["reply_text"]).strip(),
        "detected_mood": str(parsed.get("detected_mood", "calm")).strip(),
        "ui_gesture": gesture if gesture in allowed_gestures else "calm_wave",
        "risk_level": risk if risk in allowed_risk else "none",
    }


async def execute_voice_turn(
        db: AsyncSession,
        *,
        user_id: str,
        carrier_id: str | None,
        transcript: str,
        occurred_at: datetime | None = None,
) -> VoiceTurnResult:
    clean_text = transcript.strip()
    if not clean_text:
        raise ValueError("El transcript está vacío.")
    timestamp = occurred_at or datetime.now(timezone.utc)

    # 1. Historial reciente desde la BD para mantener hilo de conversación
    recent_rows = (
        await db.execute(
            select(VoiceCheckInModel.transcript, VoiceCheckInModel.assistant_reply)
            .where(VoiceCheckInModel.user_id == user_id)
            .order_by(VoiceCheckInModel.occurred_at.desc())
            .limit(4)
        )
    ).all()

    # 2. Embedding real + consulta vectorial en pgvector
    embedding = await _get_embedding(clean_text)
    relapse_score = 0.0
    try:
        vec_literal = "[" + ",".join(str(x) for x in embedding) + "]"
        rows = (
            await db.execute(
                text(
                    "SELECT similarity FROM match_voice_relapses(:uid, CAST(:emb AS vector), 45, 5)"
                ),
                {"uid": user_id, "emb": vec_literal},
            )
        ).all()
        if rows:
            relapse_score = max(float(r[0] or 0.0) for r in rows)
    except Exception:
        relapse_score = 0.0

    relapse_detected = relapse_score >= 0.82

    # 3. Respuesta real del LLM (nada quemado)
    ai = await _generate_companion_reply(clean_text, relapse_score, recent_rows)
    checkin_id = f"VC-{uuid.uuid4().hex[:12].upper()}"

    # 4. Alerta solo si hay riesgo alto Y vínculo activo en BD (no falla si no hay vínculo)
    alert_sent = False
    if ai["risk_level"] == "high":
        links = (
            await db.execute(
                select(CareLinkModel).where(
                    CareLinkModel.carrier_user_id == user_id,
                    CareLinkModel.status == "ACTIVE",
                    )
            )
        ).scalars().all()
        for link in links:
            db.add(
                UserNotificationModel(
                    id=f"NTF-{uuid.uuid4().hex[:12].upper()}",
                    recipient_user_id=link.caregiver_user_id,
                    actor_user_id=user_id,
                    kind="urgent_alert",
                    reference_id=checkin_id,
                    title="Alerta urgente de acompañamiento",
                    body="Necesita apoyo urgente y comunicación inmediata.",
                )
            )
            alert_sent = True

    # 5. Guardar en voice_checkins (incluye embedding)
    db.add(
        VoiceCheckInModel(
            id=checkin_id,
            user_id=user_id,
            carrier_id=carrier_id,
            occurred_at=timestamp,
            transcript=clean_text,
            assistant_reply=ai["reply_text"],
            detected_mood=ai["detected_mood"],
            ui_gesture=ai["ui_gesture"],
            risk_level=ai["risk_level"],
            relapse_score=relapse_score,
            relapse_detected=relapse_detected,
            caregiver_alert_sent=alert_sent,
            embedding_json=embedding,
        )
    )
    await db.commit()

    return VoiceTurnResult(
        checkin_id=checkin_id,
        transcript=clean_text,
        reply_text=ai["reply_text"],
        detected_mood=ai["detected_mood"],
        ui_gesture=ai["ui_gesture"],
        risk_level=ai["risk_level"],
        relapse_detected=relapse_detected,
        relapse_score=round(relapse_score, 3),
    )