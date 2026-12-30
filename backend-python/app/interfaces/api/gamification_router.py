from __future__ import annotations

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.gamification_use_cases import GamificationUseCases
from app.infrastructure.persistence.database import AsyncSessionLocal
from app.infrastructure.persistence.models import AuthUserModel, GamificationProfileModel
from app.interfaces.api.dependencies import get_gamification_uc

router = APIRouter(prefix="/gamification", tags=["Gamification & CalmPoints"])


async def _get_async_db():
    async with AsyncSessionLocal() as session:
        yield session


@router.post("/me/link-points")
async def link_my_points(db: AsyncSession = Depends(_get_async_db)):
    result = await db.execute(select(AuthUserModel).order_by(AuthUserModel.created_at.asc()))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="Usuario no encontrado en users")

    prof_res = await db.execute(
        select(GamificationProfileModel).where(GamificationProfileModel.carrier_id == user.kayra_id)
    )
    profile = prof_res.scalar_one_or_none()

    if profile is None:
        profile = GamificationProfileModel(
            carrier_id=user.kayra_id,
            user_id=user.id,
            calm_points=0,
            weekly_goal=300,
            streak_days=0,
            chest_unlocked=False,
            chest_opened=False,
            badges_json="[]",
            breathing_sessions_completed=0,
            updated_at=datetime.now(timezone.utc),
        )
        db.add(profile)
    elif hasattr(profile, "user_id") and not profile.user_id:
        profile.user_id = user.id

    await db.commit()
    await db.refresh(profile)
    return {
        "user_id": user.id,
        "carrier_id": profile.carrier_id,
        "full_name": f"{user.first_name} {user.last_name}".strip(),
        "calm_points": int(profile.calm_points or 0),
    }


# --- Rutas existentes de tus compañeros (intactas) ---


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