from __future__ import annotations

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.gamification_use_cases import GamificationUseCases
from app.infrastructure.persistence.database import AsyncSessionLocal
from app.infrastructure.persistence.models import (
    AuthUserModel,
    GamificationProfileModel,
    UserNotificationModel,
)
from app.interfaces.api.dependencies import get_gamification_uc

router = APIRouter(prefix="/gamification", tags=["Gamification & CalmPoints"])


class LinkPointsRequest(BaseModel):
    user_id: str | None = None
    carrier_id: str | None = None
    points_delta: int = 20
    reason: str = "voice_checkin"


async def _get_async_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session


@router.post("/me/link-points")
async def link_my_points(
        payload: LinkPointsRequest | None = None,
        authorization: str | None = Header(default=None),
        db: AsyncSession = Depends(_get_async_db),
):
    await db.rollback()

    data = payload or LinkPointsRequest()
    delta = max(0, int(data.points_delta or 0))

    user_stmt = select(AuthUserModel)
    if data.user_id:
        user_stmt = user_stmt.where(AuthUserModel.id == data.user_id)
    elif data.carrier_id:
        user_stmt = user_stmt.where(AuthUserModel.link_code == data.carrier_id)

    user = (await db.execute(user_stmt)).scalars().first()
    if user is None:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    profile = (
        await db.execute(
            select(GamificationProfileModel).where(
                GamificationProfileModel.user_id == user.id
            )
        )
    ).scalars().first()

    if profile is None and user.link_code:
        profile = (
            await db.execute(
                select(GamificationProfileModel).where(
                    GamificationProfileModel.carrier_id == user.link_code
                )
            )
        ).scalars().first()

    created = False
    if profile is None:
        carrier_pk = (data.carrier_id or user.link_code or user.id[:16])[:16]
        profile = GamificationProfileModel(
            carrier_id=carrier_pk,
            user_id=user.id,
            calm_points=0,
            updated_at=datetime.now(timezone.utc),
        )
        db.add(profile)
        await db.flush()
        created = True
    elif profile.user_id is None:
        profile.user_id = user.id

    if delta > 0:
        profile.calm_points = (profile.calm_points or 0) + delta
        profile.updated_at = datetime.now(timezone.utc)

    if created:
        db.add(
            UserNotificationModel(
                id=f"NTF-{user.id[:8]}-PTS",
                recipient_user_id=user.id,
                actor_user_id=user.id,
                kind="gamification_linked",
                reference_id=profile.carrier_id[:36],
                title="Puntos activados",
                body="Tu perfil de CalmPoints quedó vinculado a tu cuenta.",
            )
        )

    await db.commit()
    await db.refresh(profile)

    return {
        "user_id": user.id,
        "carrier_id": profile.carrier_id,
        "calm_points": profile.calm_points or 0,
        "points": profile.calm_points or 0,
        "created": created,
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