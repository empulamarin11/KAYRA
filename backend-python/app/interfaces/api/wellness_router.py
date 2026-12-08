from __future__ import annotations

from fastapi import APIRouter, Depends

from app.application.use_cases.wellness_use_cases import WellnessUseCases
from app.interfaces.api.dependencies import get_wellness_uc
from app.interfaces.api.schemas import EmotionalCheckInRequest

router = APIRouter(prefix="/wellness", tags=["Wellness & KawsayBaseline"])


@router.get("/baseline/{carrier_id}")
async def get_baseline(
    carrier_id: str,
    uc: WellnessUseCases = Depends(get_wellness_uc),
):
    return await uc.get_baseline_and_deviation(carrier_id)


@router.post("/checkin")
async def emotional_checkin(
    body: EmotionalCheckInRequest,
    uc: WellnessUseCases = Depends(get_wellness_uc),
):
    return await uc.record_emotional_checkin(
        carrier_id=body.carrier_id,
        emotion=body.emotion,
        note=body.note,
    )


@router.post("/simulate-48h-deviation/{carrier_id}")
async def simulate_deviation(
    carrier_id: str,
    uc: WellnessUseCases = Depends(get_wellness_uc),
):
    return await uc.simulate_48h_deviation(carrier_id)
