from __future__ import annotations

from datetime import datetime
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.communication.voice_companion import (
    execute_voice_turn,
    transcribe_audio_bytes,
)
from app.interfaces.api.dependencies import get_db_session

router = APIRouter(prefix="/communication/voice-companion", tags=["voice-companion"])


class VoiceTurnRequest(BaseModel):
    user_id: str
    carrier_id: str | None = None
    transcript: str
    occurred_at: datetime | None = None


class VoiceTurnResponse(BaseModel):
    checkin_id: str
    transcript: str
    reply_text: str
    detected_mood: str
    ui_gesture: str
    risk_level: str
    relapse_detected: bool
    relapse_score: float


@router.post("/turn", response_model=VoiceTurnResponse)
async def voice_turn(payload: VoiceTurnRequest, db: AsyncSession = Depends(get_db_session)):
    try:
        result = await execute_voice_turn(
            db,
            user_id=payload.user_id,
            carrier_id=payload.carrier_id,
            transcript=payload.transcript,
            occurred_at=payload.occurred_at,
        )
        return VoiceTurnResponse(**result.__dict__)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/turn-audio", response_model=VoiceTurnResponse)
async def voice_turn_audio(
        file: UploadFile = File(...),
        user_id: str = Form(...),
        carrier_id: str | None = Form(None),
        occurred_at: datetime | None = Form(None),
        db: AsyncSession = Depends(get_db_session),
):
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="El archivo de audio está vacío.")
    try:
        transcript = await transcribe_audio_bytes(
            audio_bytes,
            filename=file.filename or "audio.m4a",
            content_type=file.content_type or "audio/m4a",
        )
        result = await execute_voice_turn(
            db,
            user_id=user_id,
            carrier_id=carrier_id,
            transcript=transcript,
            occurred_at=occurred_at,
        )
        return VoiceTurnResponse(**result.__dict__)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc