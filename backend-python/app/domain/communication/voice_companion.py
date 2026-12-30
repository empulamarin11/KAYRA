from __future__ import annotations

import base64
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

# URL base de la API de Gemini
GEMINI_BASE_URL = (
        os.getenv("GEMINI_BASE_URL") or "https://generativelanguage.googleapis.com/v1beta"
).rstrip("/")

SYSTEM_PROMPT = """Eres KAYRA, un acompañante emocional cálido, claro y sereno (no reemplazas psicoterapia ni das diagnósticos médicos).
Responde en español natural, empático y directo, con frases breves que suenen bien en voz alta (máximo 2-3 oraciones).
Valida lo que la persona siente, ofrece una contención concreta y termina con una sola pregunta abierta suave para seguir conversando.

Si detectas señales de autolesión, ideación suicida o crisis grave, marca risk_level como "high" y prioriza contención inmediata y recordarle que no está sola.

Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "transcript": "transcripción exacta de lo que dijo el usuario (si viene audio)",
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

_DISCOVERED_EMBED_MODEL: str | None = None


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


def _require_gemini_key() -> str:
    """Obtiene la API key de Gemini o lanza error claro si falta."""
    api_key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    if not api_key:
        raise RuntimeError("Falta GEMINI_API_KEY en backend-python/.env")
    return api_key


def _get_candidate_models() -> list[str]:
    """Lee la lista de modelos candidatos desde GEMINI_MODELS."""
    raw = os.getenv("GEMINI_MODELS", "")
    models = [m.strip().removeprefix("models/") for m in raw.split(",") if m.strip()]
    if not models:
        raise RuntimeError("Falta GEMINI_MODELS en backend-python/.env")
    return models


def _clean_mime_type(content_type: str | None) -> str:
    """Quita parámetros como ';codecs=opus' para que Gemini acepte el MIME."""
    if not content_type:
        return "audio/mp4"
    return content_type.split(";", 1)[0].strip() or "audio/mp4"


async def _resolve_embedding_model(api_key: str) -> str:
    """Resuelve el modelo de embeddings configurado o lo autodetecta."""
    global _DISCOVERED_EMBED_MODEL
    env_model = (os.getenv("GEMINI_EMBEDDING_MODEL") or "").strip().removeprefix("models/")
    if env_model:
        return env_model
    if _DISCOVERED_EMBED_MODEL:
        return _DISCOVERED_EMBED_MODEL

    async with httpx.AsyncClient(timeout=20) as client:
        res = await client.get(f"{GEMINI_BASE_URL}/models", params={"key": api_key})
        res.raise_for_status()
        models = res.json().get("models") or []

    for item in models:
        methods = item.get("supportedGenerationMethods") or []
        name = (item.get("name") or "").removeprefix("models/")
        if "embedContent" in methods and name:
            _DISCOVERED_EMBED_MODEL = name
            return name

    raise RuntimeError("No se encontró un modelo de embeddings disponible en Gemini.")


async def _get_embedding(text_value: str) -> list[float]:
    """Genera el vector de embedding para la transcripción."""
    api_key = _require_gemini_key()
    embed_model = await _resolve_embedding_model(api_key)

    async with httpx.AsyncClient(timeout=20) as client:
        res = await client.post(
            f"{GEMINI_BASE_URL}/models/{embed_model}:embedContent",
            params={"key": api_key},
            json={
                "model": f"models/{embed_model}",
                "content": {"parts": [{"text": text_value[:4000]}]},
            },
        )
        res.raise_for_status()
        payload = res.json()
        if "embedding" in payload and "values" in payload["embedding"]:
            return payload["embedding"]["values"]
        raise RuntimeError("Respuesta de embeddings sin valores.")


async def _call_gemini_json(parts: list[dict]) -> dict:
    """Llama a Gemini probando los modelos configurados y valida el JSON de salida."""
    api_key = _require_gemini_key()
    candidates = _get_candidate_models()
    last_error: Exception | None = None

    async with httpx.AsyncClient(timeout=45) as client:
        for model in candidates:
            try:
                res = await client.post(
                    f"{GEMINI_BASE_URL}/models/{model}:generateContent",
                    params={"key": api_key},
                    json={
                        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
                        "contents": [{"role": "user", "parts": parts}],
                        "generationConfig": {
                            "temperature": 0.6,
                            "responseMimeType": "application/json",
                        },
                    },
                )
                res.raise_for_status()
                data = res.json()
                candidates_out = data.get("candidates") or []
                raw_text = candidates_out[0]["content"]["parts"][0]["text"]
                parsed = json.loads(raw_text)

                allowed_gestures = {"big_hug", "kiss_care", "calm_wave", "none"}
                allowed_risk = {"none", "medium", "high"}
                gesture = parsed.get("ui_gesture", "calm_wave")
                risk = parsed.get("risk_level", "none")

                return {
                    "transcript": str(parsed.get("transcript") or "").strip(),
                    "reply_text": str(parsed["reply_text"]).strip(),
                    "detected_mood": str(parsed.get("detected_mood", "calm")).strip(),
                    "ui_gesture": gesture if gesture in allowed_gestures else "calm_wave",
                    "risk_level": risk if risk in allowed_risk else "none",
                }
            except Exception as exc:
                last_error = exc
                continue

    raise RuntimeError(f"Ningún modelo de GEMINI_MODELS respondió: {last_error}")


def _build_context_part(recent_turns: list[tuple[str, str]], relapse_score: float) -> str:
    """Arma el historial reciente y la nota interna de similitud vectorial."""
    lines: list[str] = []
    if recent_turns:
        lines.append("Historial reciente del usuario (para mantener continuidad):")
        for user_msg, ai_msg in reversed(recent_turns):
            lines.append(f"- Usuario: {user_msg}\n- KAYRA: {ai_msg}")
    if relapse_score >= 0.82:
        lines.append(
            f"Nota interna: similitud vectorial alta ({relapse_score:.2f}) con episodios previos similares; "
            "acompaña con especial delicadeza sin alarmar ni decir la cifra."
        )
    return "\n".join(lines)


async def _query_relapse_score(db: AsyncSession, user_id: str, embedding: list[float]) -> float:
    """Consulta similitud histórica en pgvector; registra error si falla."""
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
            return max(float(r[0] or 0.0) for r in rows)
    except Exception as exc:
        print(f"[voice_companion] match_voice_relapses error: {exc}")
        return 0.0
    return 0.0


async def _persist_turn(
        db: AsyncSession,
        *,
        user_id: str,
        carrier_id: str | None,  # Se mantiene por compatibilidad de firma con el router
        transcript: str,
        occurred_at: datetime | None,
        ai: dict,
        embedding: list[float],
        relapse_score: float,
) -> VoiceTurnResult:
    """Guarda la sesión de voz y, si hay riesgo alto, notifica al círculo activo."""
    _ = carrier_id
    timestamp = occurred_at or datetime.now(timezone.utc)
    relapse_detected = relapse_score >= 0.82
    checkin_id = f"VC-{uuid.uuid4().hex[:12].upper()}"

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

    # Usa solo columnas reales de VoiceSessionModel (alias VoiceCheckInModel)
    db.add(
        VoiceCheckInModel(
            id=checkin_id,
            user_id=user_id,
            occurred_at=timestamp,
            transcript=transcript,
            assistant_reply=ai["reply_text"],
            detected_mood=ai["detected_mood"],
            ui_gesture=ai["ui_gesture"],
            risk_level=ai["risk_level"],
            relapse_score=relapse_score,
            relapse_detected=relapse_detected,
            alert_sent=alert_sent,
            embedding=embedding,
            embedding_json=embedding,
        )
    )
    await db.commit()

    return VoiceTurnResult(
        checkin_id=checkin_id,
        transcript=transcript,
        reply_text=ai["reply_text"],
        detected_mood=ai["detected_mood"],
        ui_gesture=ai["ui_gesture"],
        risk_level=ai["risk_level"],
        relapse_detected=relapse_detected,
        relapse_score=round(relapse_score, 3),
    )


async def execute_voice_turn(
        db: AsyncSession,
        *,
        user_id: str,
        carrier_id: str | None,
        transcript: str,
        occurred_at: datetime | None = None,
) -> VoiceTurnResult:
    """Procesa un turno de voz a partir de texto ya transcrito."""
    clean_text = transcript.strip()
    if not clean_text:
        raise ValueError("El transcript está vacío.")

    recent_rows = (
        await db.execute(
            select(VoiceCheckInModel.transcript, VoiceCheckInModel.assistant_reply)
            .where(VoiceCheckInModel.user_id == user_id)
            .order_by(VoiceCheckInModel.occurred_at.desc())
            .limit(4)
        )
    ).all()

    embedding = await _get_embedding(clean_text)
    relapse_score = await _query_relapse_score(db, user_id, embedding)

    context_str = _build_context_part(recent_rows, relapse_score)
    parts: list[dict] = []
    if context_str:
        parts.append({"text": context_str})
    parts.append({"text": f"Mensaje del usuario: {clean_text}"})

    ai = await _call_gemini_json(parts)
    ai["transcript"] = clean_text

    return await _persist_turn(
        db,
        user_id=user_id,
        carrier_id=carrier_id,
        transcript=clean_text,
        occurred_at=occurred_at,
        ai=ai,
        embedding=embedding,
        relapse_score=relapse_score,
    )


async def execute_audio_voice_turn(
        db: AsyncSession,
        *,
        user_id: str,
        carrier_id: str | None,
        audio_bytes: bytes,
        content_type: str,
        occurred_at: datetime | None = None,
) -> VoiceTurnResult:
    """Transcribe y responde a un audio enviado por el usuario, guardando la sesión."""
    if not audio_bytes:
        raise ValueError("El archivo de audio está vacío.")

    recent_rows = (
        await db.execute(
            select(VoiceCheckInModel.transcript, VoiceCheckInModel.assistant_reply)
            .where(VoiceCheckInModel.user_id == user_id)
            .order_by(VoiceCheckInModel.occurred_at.desc())
            .limit(4)
        )
    ).all()

    context_str = _build_context_part(recent_rows, 0.0)
    parts: list[dict] = []
    if context_str:
        parts.append({"text": context_str})
    parts.append({"text": "Escucha este audio del usuario, transcríbelo fielmente y responde."})
    parts.append(
        {
            "inline_data": {
                "mime_type": _clean_mime_type(content_type),
                "data": base64.b64encode(audio_bytes).decode("ascii"),
            }
        }
    )

    ai = await _call_gemini_json(parts)
    transcript = ai["transcript"]
    if not transcript:
        raise ValueError("No se detectó voz clara en el audio.")

    embedding = await _get_embedding(transcript)
    relapse_score = await _query_relapse_score(db, user_id, embedding)

    if relapse_score >= 0.82:
        ai = await _call_gemini_json(
            [
                {"text": _build_context_part(recent_rows, relapse_score)},
                {"text": f"Mensaje del usuario: {transcript}"},
            ]
        )
        ai["transcript"] = transcript

    return await _persist_turn(
        db,
        user_id=user_id,
        carrier_id=carrier_id,
        transcript=transcript,
        occurred_at=occurred_at,
        ai=ai,
        embedding=embedding,
        relapse_score=relapse_score,
    )