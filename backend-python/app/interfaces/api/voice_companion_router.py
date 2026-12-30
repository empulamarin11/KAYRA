from __future__ import annotations

from datetime import datetime
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.communication.voice_companion import execute_voice_turn
from app.interfaces.api.dependencies import get_db_session

router = APIRouter(prefix="/communication/voice-companion", tags=["voice-companion"])


class VoiceTurnRequest(BaseModel):
    user_id: str
    carrier_id: str | None = None
    transcript: str
    occurred_at: datetime | None = None


class VoiceTurnResponse(BaseModel):
    checkin_id: str
    reply_text: str
    ui_gesture: str
    risk_level: str
    relapse_detected: bool
    relapse_score: float


@router.post("/turn", response_model=VoiceTurnResponse)
async def voice_turn(payload: VoiceTurnRequest, db: AsyncSession = Depends(get_db_session)):
    result = await execute_voice_turn(
        db,
        user_id=payload.user_id,
        carrier_id=payload.carrier_id,
        transcript=payload.transcript,
        occurred_at=payload.occurred_at,
    )
    return VoiceTurnResponse(**result.__dict__)