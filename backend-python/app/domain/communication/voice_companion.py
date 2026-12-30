from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
import os
import re
import uuid
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.persistence.models import (
    CareLinkModel,
    UserNotificationModel,
    VoiceCheckInModel,
)

HIGH_RISK_PATTERNS = re.compile(
    r"(no quiero vivir|matarme|quitarme la vida|suicid|hacerme da[ñn]o|no puedo m[aá]s)",
    re.IGNORECASE,
)
HUG_PATTERNS = re.compile(r"(triste|llorar|sola|cansada|mal|angustia|abrazo|miedo)", re.IGNORECASE)
KISS_PATTERNS = re.compile(r"(gracias|te quiero|cari[ñn]o|beso|me ayudaste)", re.IGNORECASE)


@dataclass
class VoiceTurnResult:
    checkin_id: str
    reply_text: str
    ui_gesture: str
    risk_level: str
    relapse_detected: bool
    relapse_score: float


async def _get_embedding(text_value: str) -> list[float] | None:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key or not text_value.strip():
        return None
    try:
        import httpx

        async with httpx.AsyncClient(timeout=12) as client:
            res = await client.post(
                "https://api.openai.com/v1/embeddings",
                headers={"Authorization": f"Bearer {api_key}"},
                json={"model": "text-embedding-3-small", "input": text_value[:4000]},
            )
            res.raise_for_status()
            return res.json()["data"][0]["embedding"]
    except Exception:
        return None


async def execute_voice_turn(
        db: AsyncSession,
        *,
        user_id: str,
        carrier_id: str | None,
        transcript: str,
        occurred_at: datetime | None = None,
) -> VoiceTurnResult:
    clean_text = transcript.strip()
    timestamp = occurred_at or datetime.now(timezone.utc)

    is_high_risk = bool(HIGH_RISK_PATTERNS.search(clean_text))
    risk_level = "high" if is_high_risk else ("medium" if HUG_PATTERNS.search(clean_text) else "none")

    if is_high_risk:
        ui_gesture = "big_hug"
        reply_text = "Te escucho y no estás sola. Ya avisé a tu círculo de cuidado para que te acompañen. ¿Cómo te sientes ahora?"
    elif KISS_PATTERNS.search(clean_text):
        ui_gesture = "kiss_care"
        reply_text = "Qué lindo escucharte así. Seguimos aquí contigo. ¿Cómo te sientes ahora?"
    elif HUG_PATTERNS.search(clean_text):
        ui_gesture = "big_hug"
        reply_text = "Siento que estés pasando por un momento pesado. Podemos ir despacio hoy. ¿Cómo te sientes ahora?"
    else:
        ui_gesture = "calm_wave"
        reply_text = "Gracias por compartirlo. Aquí sigo contigo. ¿Cómo te sientes ahora?"

    relapse_score = 0.0
    embedding = await _get_embedding(clean_text)
    if embedding is not None:
        try:
            vec_literal = "[" + ",".join(str(x) for x in embedding) + "]"
            rows = (
                await db.execute(
                    text("""
                         SELECT similarity FROM match_voice_relapses(
                                 :uid, CAST(:emb AS vector), 45, 5
                                                )
                         """),
                    {"uid": user_id, "emb": vec_literal},
                )
            ).all()
            if rows:
                relapse_score = max(float(r[0] or 0.0) for r in rows)
        except Exception:
            relapse_score = 0.0

    relapse_detected = relapse_score >= 0.82
    checkin_id = f"VC-{uuid.uuid4().hex[:12].upper()}"

    alert_sent = False
    if is_high_risk:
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

    db.add(
        VoiceCheckInModel(
            id=checkin_id,
            user_id=user_id,
            carrier_id=carrier_id,
            occurred_at=timestamp,
            transcript=clean_text,
            assistant_reply=reply_text,
            detected_mood="urgent" if is_high_risk else ("sad" if ui_gesture == "big_hug" else "calm"),
            ui_gesture=ui_gesture,
            risk_level=risk_level,
            relapse_score=relapse_score,
            relapse_detected=relapse_detected,
            caregiver_alert_sent=alert_sent,
            embedding_json=embedding,
        )
    )
    await db.commit()

    return VoiceTurnResult(
        checkin_id=checkin_id,
        reply_text=reply_text,
        ui_gesture=ui_gesture,
        risk_level=risk_level,
        relapse_detected=relapse_detected,
        relapse_score=round(relapse_score, 3),
    )