from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.application.use_cases.identity_use_cases import IdentityUseCases
from app.interfaces.api.dependencies import get_identity_uc
from app.interfaces.api.schemas import (
    DemoLoginRequest,
    LinkIdsRequest,
    LopdpConsentUpdateRequest,
    RegisterRequest,
)

import hashlib
import hmac
import re
import secrets
import uuid
from datetime import datetime, timezone

from fastapi import Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.persistence.database import AsyncSessionLocal
from app.infrastructure.persistence.models import (
    AuthUserModel,
    CareLinkModel,
    LopdpConsentRecordModel,
)
from app.interfaces.api.schemas import UserLoginV2Request, UserRegisterV2Request


router = APIRouter(prefix="/auth", tags=["Identity & LOPDP"])


@router.post("/demo-login")
async def demo_login(
    body: DemoLoginRequest,
    uc: IdentityUseCases = Depends(get_identity_uc),
):
    try:
        result = await uc.demo_login(body.unique_id)
        consent = result.get("consent")
        return {
            "role": result["role"],
            "unique_id": result["unique_id"],
            "full_name": result["full_name"],
            "paired_id": result["paired_id"],
            "paired_name": result["paired_name"],
            "device_mac": result["device_mac"],
            "consent": (
                {
                    "share_realtime_location": consent.share_realtime_location,
                    "share_biometrics_and_kawsay": consent.share_biometrics_and_kawsay,
                    "emergency_ecu911_escalation": consent.emergency_ecu911_escalation,
                    "sms_fallback_enabled": consent.sms_fallback_enabled,
                    "is_active": consent.is_active,
                }
                if consent
                else None
            ),
        }
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/register")
async def register(
    body: RegisterRequest,
    uc: IdentityUseCases = Depends(get_identity_uc),
):
    result = await uc.register_user(
        full_name=body.full_name,
        role=body.role,
        phone_number=body.phone_number,
        age=body.age,
        relationship=body.relationship,
        device_mac=body.device_mac,
        pair_with_id=body.pair_with_id,
        share_realtime_location=body.share_realtime_location,
        share_biometrics_and_kawsay=body.share_biometrics_and_kawsay,
    )
    consent = result.get("consent")
    return {
        "role": result["role"],
        "unique_id": result["unique_id"],
        "full_name": result["full_name"],
        "paired_id": result["paired_id"],
        "paired_name": result["paired_name"],
        "welcome_points": result["welcome_points"],
        "consent": (
            {
                "share_realtime_location": consent.share_realtime_location,
                "share_biometrics_and_kawsay": consent.share_biometrics_and_kawsay,
                "is_active": consent.is_active,
            }
            if consent
            else None
        ),
    }


@router.put("/consent/{subject_id}")
async def update_consent(
    subject_id: str,
    body: LopdpConsentUpdateRequest,
    uc: IdentityUseCases = Depends(get_identity_uc),
):
    consent = await uc.update_lopdp_consent(
        subject_id,
        share_realtime_location=body.share_realtime_location,
        share_biometrics_and_kawsay=body.share_biometrics_and_kawsay,
        emergency_ecu911_escalation=body.emergency_ecu911_escalation,
        sms_fallback_enabled=body.sms_fallback_enabled,
    )
    return {
        "subject_id": consent.subject_id,
        "share_realtime_location": consent.share_realtime_location,
        "share_biometrics_and_kawsay": consent.share_biometrics_and_kawsay,
        "emergency_ecu911_escalation": consent.emergency_ecu911_escalation,
        "sms_fallback_enabled": consent.sms_fallback_enabled,
        "is_active": consent.is_active,
        "updated_at": consent.updated_at.isoformat(),
    }


@router.post("/link")
async def link_ids(
    body: LinkIdsRequest,
    uc: IdentityUseCases = Depends(get_identity_uc),
):
    try:
        return await uc.link_ids(body.carrier_id, body.caregiver_id)
    except (ValueError, PermissionError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


def _normalize_username(raw: str) -> str:
    return re.sub(r"[^a-z0-9._-]", "", raw.strip().lower())


def _mask_national_id(national_id: str) -> str:
    clean = re.sub(r"\s+", "", national_id.strip())
    if len(clean) <= 4:
        return "X" * len(clean)
    return ("X" * (len(clean) - 4)) + clean[-4:]


def _hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=2**14, r=8, p=1)
    return f"scrypt${salt}${digest.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, salt, expected_hex = stored_hash.split("$", 2)
        if scheme != "scrypt":
            return False
        digest = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=2**14, r=8, p=1)
        return hmac.compare_digest(digest.hex(), expected_hex)
    except Exception:
        return False


async def _suggest_usernames(session: AsyncSession, base_username: str) -> list[str]:
    clean = _normalize_username(base_username) or "usuario"
    candidates = [
        f"{clean}17",
        f"{clean}.uio",
        f"{clean}_{datetime.now(timezone.utc).year}",
        f"{clean}_{secrets.randbelow(900) + 100}",
    ]
    res = await session.execute(select(AuthUserModel.username).where(AuthUserModel.username.in_(candidates)))
    taken = set(res.scalars().all())
    return [c for c in candidates if c not in taken][:3]


@router.get("/username-check")
async def check_username(username: str = Query(..., min_length=3, max_length=40)):
    clean = _normalize_username(username)
    async with AsyncSessionLocal() as session:
        existing = await session.execute(select(AuthUserModel.id).where(AuthUserModel.username == clean))
        is_taken = existing.scalar_one_or_none() is not None
        if not is_taken:
            return {"username": clean, "available": True, "suggestions": []}
        suggestions = await _suggest_usernames(session, clean)
        return {"username": clean, "available": False, "suggestions": suggestions}


@router.post("/register-account")
async def register_account_v2(body: UserRegisterV2Request):
    if not body.consent_lopdp:
        raise HTTPException(
            status_code=400,
            detail="Debes aceptar el consentimiento LOPDP para crear tu cuenta.",
        )

    clean_username = _normalize_username(body.username)
    if len(clean_username) < 3:
        raise HTTPException(status_code=400, detail="El usuario debe tener al menos 3 caracteres válidos.")

    async with AsyncSessionLocal() as session:
        existing = await session.execute(select(AuthUserModel).where(AuthUserModel.username == clean_username))
        if existing.scalar_one_or_none():
            suggestions = await _suggest_usernames(session, clean_username)
            raise HTTPException(
                status_code=409,
                detail={
                    "message": f"El usuario '{clean_username}' ya está ocupado.",
                    "suggestions": suggestions,
                },
            )

        user_id = str(uuid.uuid4())
        link_code = f"KRY-{secrets.randbelow(9000) + 1000}"
        now = datetime.now(timezone.utc)
        user = AuthUserModel(
            id=user_id,
            link_code=link_code,
            username=clean_username,
            first_name=body.first_name.strip(),
            last_name=body.last_name.strip(),
            national_id=body.national_id.strip(),
            national_id_masked=_mask_national_id(body.national_id),
            phone_number=body.phone_number.strip(),
            password_hash=_hash_password(body.password),
            created_at=now,
        )
        session.add(user)
        consent = LopdpConsentRecordModel(
            id=str(uuid.uuid4()),
            user_id=user_id,
            accepted=True,
            policy_version=body.consent_version or "v1",
            accepted_at=now,
            updated_at=now,
        )
        session.add(consent)
        await session.commit()

        return {
            "id": user.id,
            "link_code": user.link_code,
            "username": user.username,
            "full_name": f"{user.first_name} {user.last_name}".strip(),
            "national_id_masked": user.national_id_masked,
            "phone_number": user.phone_number,
            "consent_lopdp": True,
        }


@router.post("/login")
async def login_account_v2(body: UserLoginV2Request):
    clean_username = _normalize_username(body.username)
    async with AsyncSessionLocal() as session:
        res = await session.execute(select(AuthUserModel).where(AuthUserModel.username == clean_username))
        user = res.scalar_one_or_none()
        if not user or not _verify_password(body.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos.")

        links_as_carrier = await session.execute(
            select(CareLinkModel).where(CareLinkModel.carrier_user_id == user.id, CareLinkModel.status == "ACTIVE")
        )
        links_as_caregiver = await session.execute(
            select(CareLinkModel).where(CareLinkModel.caregiver_user_id == user.id, CareLinkModel.status == "ACTIVE")
        )

        carrier_links = links_as_carrier.scalars().all()
        caregiver_links = links_as_caregiver.scalars().all()

        return {
            "id": user.id,
            "link_code": user.link_code,
            "username": user.username,
            "full_name": f"{user.first_name} {user.last_name}".strip(),
            "national_id_masked": user.national_id_masked,
            "phone_number": user.phone_number,
            "has_carrier_links": len(carrier_links) > 0,
            "has_caregiver_links": len(caregiver_links) > 0,
            "active_role": "caregiver" if caregiver_links and not carrier_links else "carrier",
        }