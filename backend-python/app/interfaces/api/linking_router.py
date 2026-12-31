from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.persistence.database import AsyncSessionLocal
from app.infrastructure.persistence.models import (
    AuthUserModel,
    CareLinkModel,
    UserNotificationModel,
)

linking_router = APIRouter(prefix="/api/linking", tags=["linking"])


async def get_db():
    async with AsyncSessionLocal() as db:
        yield db


class UpdateProfileRequest(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=80)
    last_name: str = Field(..., min_length=1, max_length=80)


class DirectConnectRequest(BaseModel):
    target_link_code: str = Field(..., min_length=3, max_length=32)


async def _get_current_user(
        db: AsyncSession,
        x_user_id: str | None,
        authorization: str | None,
) -> AuthUserModel:
    user_id = (x_user_id or "").strip()
    if not user_id and authorization and authorization.lower().startswith("bearer "):
        user_id = authorization.split(" ", 1)[1].strip()
    if not user_id:
        raise HTTPException(status_code=401, detail="Falta usuario autenticado")

    res = await db.execute(select(AuthUserModel).where(AuthUserModel.id == user_id))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return user


def _full_name(user: AuthUserModel | None) -> str:
    if not user:
        return "Usuario KAYRA"
    name = f"{user.first_name or ''} {user.last_name or ''}".strip()
    return name or user.username or "Usuario KAYRA"


@linking_router.get("/me")
async def get_me(
        db: AsyncSession = Depends(get_db),
        x_user_id: str | None = Header(default=None),
        authorization: str | None = Header(default=None),
):
    user = await _get_current_user(db, x_user_id, authorization)
    res = await db.execute(
        select(func.count(UserNotificationModel.id)).where(
            UserNotificationModel.recipient_user_id == user.id,
            UserNotificationModel.is_read.is_(False),
            )
    )
    unread_count = res.scalar() or 0
    return {
        "id": str(user.id),
        "first_name": user.first_name,
        "last_name": user.last_name,
        "link_code": user.link_code,
        "unread_notifications": int(unread_count),
    }


@linking_router.patch("/me")
async def update_me(
        payload: UpdateProfileRequest,
        db: AsyncSession = Depends(get_db),
        x_user_id: str | None = Header(default=None),
        authorization: str | None = Header(default=None),
):
    user = await _get_current_user(db, x_user_id, authorization)
    user.first_name = payload.first_name.strip()
    user.last_name = payload.last_name.strip()
    await db.commit()
    await db.refresh(user)
    return {
        "id": str(user.id),
        "first_name": user.first_name,
        "last_name": user.last_name,
        "link_code": user.link_code,
    }


@linking_router.post("/connect")
async def connect_directly(
        payload: DirectConnectRequest,
        db: AsyncSession = Depends(get_db),
        x_user_id: str | None = Header(default=None),
        authorization: str | None = Header(default=None),
):
    user = await _get_current_user(db, x_user_id, authorization)
    target_code = payload.target_link_code.strip().upper()

    t_res = await db.execute(
        select(AuthUserModel).where(AuthUserModel.link_code == target_code)
    )
    target_user = t_res.scalar_one_or_none()
    if not target_user:
        raise HTTPException(
            status_code=404, detail="No existe un usuario con ese código"
        )
    if target_user.id == user.id:
        raise HTTPException(
            status_code=400, detail="No puedes vincularte contigo mismo"
        )

    # Quien compartió su código/QR es el paciente; quien lo ingresa/escanea es el cuidador/a
    carrier_id = target_user.id
    caregiver_id = user.id

    existing = await db.execute(
        select(CareLinkModel).where(
            CareLinkModel.status == "ACTIVE",
            CareLinkModel.carrier_user_id == carrier_id,
            CareLinkModel.caregiver_user_id == caregiver_id,
            )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="Ya estás vinculada como cuidadora de este usuario",
        )

    now = datetime.now(timezone.utc)
    link = CareLinkModel(
        id=str(uuid.uuid4()),
        carrier_user_id=carrier_id,
        caregiver_user_id=caregiver_id,
        status="ACTIVE",
        share_realtime_location=True,
        share_biometrics_and_kawsay=True,
        created_at=now,
    )
    db.add(link)

    db.add(
        UserNotificationModel(
            id=str(uuid.uuid4()),
            recipient_user_id=target_user.id,
            actor_user_id=user.id,
            kind="LINK_CONNECTED",
            reference_id=str(link.id),
            title="Nueva cuidadora vinculada",
            body=f"{_full_name(user)} se vinculó contigo como tu cuidadora.",
            is_read=False,
            created_at=now,
        )
    )
    db.add(
        UserNotificationModel(
            id=str(uuid.uuid4()),
            recipient_user_id=user.id,
            actor_user_id=target_user.id,
            kind="LINK_CONNECTED",
            reference_id=str(link.id),
            title="Vinculación confirmada",
            body=f"Ahora eres cuidadora de {_full_name(target_user)}.",
            is_read=False,
            created_at=now,
        )
    )
    await db.commit()

    return {
        "link_id": str(link.id),
        "status": link.status,
        "role": "caregiver",
        "peer_name": _full_name(target_user),
        "accepted_at": now.isoformat(),
    }


@linking_router.get("/links")
async def list_links(
        db: AsyncSession = Depends(get_db),
        x_user_id: str | None = Header(default=None),
        authorization: str | None = Header(default=None),
):
    user = await _get_current_user(db, x_user_id, authorization)
    res = await db.execute(
        select(CareLinkModel)
        .where(
            CareLinkModel.status == "ACTIVE",
            or_(
                CareLinkModel.carrier_user_id == user.id,
                CareLinkModel.caregiver_user_id == user.id,
                ),
            )
        .order_by(CareLinkModel.created_at.desc())
    )
    rows = res.scalars().all()

    peer_ids = {
        r.caregiver_user_id if r.carrier_user_id == user.id else r.carrier_user_id
        for r in rows
    }
    peers: dict[str, AuthUserModel] = {}
    if peer_ids:
        p_res = await db.execute(
            select(AuthUserModel).where(AuthUserModel.id.in_(peer_ids))
        )
        peers = {u.id: u for u in p_res.scalars().all()}

    links = []
    for r in rows:
        is_caregiver = r.caregiver_user_id == user.id
        peer_id = r.carrier_user_id if is_caregiver else r.caregiver_user_id
        peer = peers.get(peer_id)
        links.append(
            {
                "id": str(r.id),
                "status": r.status,
                "role": "caregiver" if is_caregiver else "carrier",
                "peer_user_id": str(peer_id),
                "peer_name": _full_name(peer),
                "peer_link_code": peer.link_code if peer else "",
                "share_realtime_location": bool(r.share_realtime_location),
                "share_biometrics_and_kawsay": bool(r.share_biometrics_and_kawsay),
                "accepted_at": r.created_at.isoformat() if r.created_at else None,
            }
        )
    return {"links": links}