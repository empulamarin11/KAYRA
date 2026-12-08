from __future__ import annotations

from datetime import datetime, timezone
import uuid

from app.domain.communication.entities import (
    AffectionTouch,
    CareRequest,
    CareRequestStatus,
    CareRequestType,
)


class CommunicationDomainService:
    """Domain factory and transition rules for AffectionTouch and CareRequest."""

    @staticmethod
    def create_care_request(
        *,
        carrier_id: str,
        caregiver_id: str,
        request_type: CareRequestType,
        latitude: float,
        longitude: float,
        location_label: str,
    ) -> CareRequest:
        if request_type == CareRequestType.NEED_TO_TALK:
            title = "Mamá, necesito hablar"
            message = "Camila solicitó hablar contigo ahora mismo desde su pantalla principal."
        else:
            title = "Mamá, voy por acá · Acompáñeme"
            message = f"Camila inició acompañamiento de ruta en {location_label}."

        return CareRequest(
            request_id=f"REQ-{uuid.uuid4().hex[:8].upper()}",
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            request_type=request_type,
            title=title,
            message=message,
            latitude=latitude,
            longitude=longitude,
            location_label=location_label,
        )

    @staticmethod
    def acknowledge_request(request: CareRequest, new_status: CareRequestStatus) -> CareRequest:
        request.status = new_status
        request.acknowledged_at = datetime.now(timezone.utc)
        return request

    @staticmethod
    def create_affection_touch(
        *,
        from_caregiver_id: str,
        to_carrier_id: str,
        message: str = "Toque de cariño 💚 Estoy contigo",
    ) -> AffectionTouch:
        return AffectionTouch(
            touch_id=f"TCH-{uuid.uuid4().hex[:8].upper()}",
            from_caregiver_id=from_caregiver_id,
            to_carrier_id=to_carrier_id,
            message=message,
        )
