from __future__ import annotations

from fastapi import APIRouter, Depends

from app.application.use_cases.safety_use_cases import SafetyUseCases
from app.interfaces.api.dependencies import get_safety_uc
from app.interfaces.api.schemas import TelemetryIngestRequest

router = APIRouter(prefix="/telemetry", tags=["Safety & IoT (RIKUY)"])


@router.post("/ingest")
async def ingest_telemetry(
    body: TelemetryIngestRequest,
    uc: SafetyUseCases = Depends(get_safety_uc),
):
    return await uc.ingest_telemetry(
        carrier_id=body.carrier_id,
        heart_rate_bpm=body.heart_rate_bpm,
        spo2_percent=body.spo2_percent,
        accel_magnitude_g=body.accel_magnitude_g,
        fall_detected=body.fall_detected,
        panic_button_pressed=body.panic_button_pressed,
        battery_percent=body.battery_percent,
        latitude=body.latitude,
        longitude=body.longitude,
        location_label=body.location_label,
        steps_delta=body.steps_delta,
    )


@router.post("/watchdog/{carrier_id}/simulate-lost")
async def simulate_watchdog_lost(
    carrier_id: str,
    uc: SafetyUseCases = Depends(get_safety_uc),
):
    return await uc.simulate_watchdog_lost(carrier_id)


@router.post("/watchdog/{carrier_id}/restore")
async def restore_watchdog_online(
    carrier_id: str,
    uc: SafetyUseCases = Depends(get_safety_uc),
):
    return await uc.restore_watchdog_online(carrier_id)
