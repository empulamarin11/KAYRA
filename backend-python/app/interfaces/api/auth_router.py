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
