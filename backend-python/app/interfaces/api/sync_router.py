from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.application.use_cases.communication_use_cases import CommunicationUseCases
from app.interfaces.api.dependencies import get_communication_uc
from app.interfaces.api.schemas import (
    AffectionTouchCreate,
    CareRequestCreate,
    CareRequestStatusUpdate,
)

router = APIRouter(prefix="/sync", tags=["Synchronization & Care Communication"])


@router.get("/snapshot/{unique_id}")
async def get_snapshot(
    unique_id: str,
    uc: CommunicationUseCases = Depends(get_communication_uc),
):
    return await uc.get_sync_snapshot(unique_id)


@router.post("/care-requests")
async def create_care_request(
    body: CareRequestCreate,
    uc: CommunicationUseCases = Depends(get_communication_uc),
):
    return await uc.send_care_request(
        carrier_id=body.carrier_id,
        request_type=body.request_type,
        latitude=body.latitude,
        longitude=body.longitude,
        location_label=body.location_label,
        note=body.note,
    )


@router.patch("/care-requests/{request_id}")
async def update_care_request(
    request_id: str,
    body: CareRequestStatusUpdate,
    uc: CommunicationUseCases = Depends(get_communication_uc),
):
    try:
        return await uc.update_request_status(request_id, body.status)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/affection-touch")
async def send_affection_touch(
    body: AffectionTouchCreate,
    uc: CommunicationUseCases = Depends(get_communication_uc),
):
    return await uc.send_affection_touch(
        from_caregiver_id=body.from_caregiver_id,
        to_carrier_id=body.to_carrier_id,
        message=body.message,
    )
