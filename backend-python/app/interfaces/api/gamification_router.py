from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.application.use_cases.gamification_use_cases import GamificationUseCases
from app.interfaces.api.dependencies import get_gamification_uc

router = APIRouter(prefix="/gamification", tags=["Gamification & CalmPoints"])


@router.get("/{carrier_id}")
async def get_gamification_profile(
    carrier_id: str,
    uc: GamificationUseCases = Depends(get_gamification_uc),
):
    try:
        return await uc.get_profile(carrier_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/{carrier_id}/breathing-complete")
async def complete_breathing_session(
    carrier_id: str,
    uc: GamificationUseCases = Depends(get_gamification_uc),
):
    try:
        return await uc.complete_breathing_session(carrier_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/{carrier_id}/open-chest")
async def open_weekly_chest(
    carrier_id: str,
    uc: GamificationUseCases = Depends(get_gamification_uc),
):
    try:
        return await uc.open_weekly_chest(carrier_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
