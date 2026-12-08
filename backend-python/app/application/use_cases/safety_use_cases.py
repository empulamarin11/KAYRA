from __future__ import annotations

from datetime import datetime, timedelta, timezone
import uuid

from app.application.ports.realtime import RealtimePublisherPort
from app.application.ports.repositories import (
    CommunicationRepositoryPort,
    IdentityRepositoryPort,
    SafetyRepositoryPort,
)
from app.domain.communication.entities import TimelineEvent
from app.domain.safety.entities import (
    GeoCoordinate,
    HeartbeatWatchdog,
    TelemetryReading,
    WatchdogStatus,
)
from app.domain.safety.services import SafetyDomainService


class SafetyUseCases:
    def __init__(
        self,
        safety_repo: SafetyRepositoryPort,
        identity_repo: IdentityRepositoryPort,
        comm_repo: CommunicationRepositoryPort,
        realtime: RealtimePublisherPort,
    ) -> None:
        self.safety_repo = safety_repo
        self.identity_repo = identity_repo
        self.comm_repo = comm_repo
        self.realtime = realtime

    async def ingest_telemetry(
        self,
        *,
        carrier_id: str,
        heart_rate_bpm: int,
        spo2_percent: float,
        accel_magnitude_g: float,
        fall_detected: bool,
        panic_button_pressed: bool,
        battery_percent: int,
        latitude: float,
        longitude: float,
        location_label: str = "",
        steps_delta: int = 0,
    ) -> dict:
        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver_id = carrier.paired_caregiver_id.value if carrier and carrier.paired_caregiver_id else None

        coord = GeoCoordinate(latitude=latitude, longitude=longitude, label=location_label)
        reading = TelemetryReading(
            reading_id=f"TEL-{uuid.uuid4().hex[:8].upper()}",
            carrier_id=carrier_id,
            heart_rate_bpm=heart_rate_bpm,
            spo2_percent=spo2_percent,
            accel_magnitude_g=accel_magnitude_g,
            fall_detected=fall_detected,
            panic_button_pressed=panic_button_pressed,
            battery_percent=battery_percent,
            location=coord,
            steps_delta=steps_delta,
        )
        await self.safety_repo.save_telemetry(reading)

        watchdog = HeartbeatWatchdog(
            carrier_id=carrier_id,
            last_heartbeat_at=reading.recorded_at,
            last_known_location=coord,
            battery_percent=battery_percent,
            status=WatchdogStatus.ONLINE,
        )
        await self.safety_repo.save_watchdog(watchdog)

        zones = await self.safety_repo.list_geofences()
        risk_level, matched_zone = SafetyDomainService.evaluate_geofences(coord, zones)
        alerts = SafetyDomainService.evaluate_telemetry(reading, zones)

        for alert in alerts:
            await self.safety_repo.save_alert(alert)
            await self.comm_repo.save_timeline_event(
                TimelineEvent(
                    event_id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
                    carrier_id=carrier_id,
                    category="safety",
                    title=alert.title,
                    detail=alert.description,
                    severity=alert.severity.value,
                )
            )

        payload = {
            "carrier_id": carrier_id,
            "heart_rate_bpm": reading.heart_rate_bpm,
            "spo2_percent": reading.spo2_percent,
            "accel_magnitude_g": reading.accel_magnitude_g,
            "fall_detected": reading.fall_detected,
            "panic_button_pressed": reading.panic_button_pressed,
            "battery_percent": reading.battery_percent,
            "latitude": reading.location.latitude,
            "longitude": reading.location.longitude,
            "location_label": reading.location.label,
            "geofence_risk": risk_level.value,
            "geofence_name": matched_zone.name if matched_zone else "Sector en ruta",
            "watchdog_status": watchdog.status.value,
            "seconds_since_beat": 0,
            "alerts": [
                {
                    "alert_id": a.alert_id,
                    "alert_type": a.alert_type,
                    "severity": a.severity.value,
                    "title": a.title,
                    "description": a.description,
                    "requires_countdown_seconds": a.requires_countdown_seconds,
                }
                for a in alerts
            ],
            "recorded_at": reading.recorded_at.isoformat(),
        }

        await self.realtime.broadcast_to_pair(
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            event_type="telemetry_update",
            payload=payload,
        )
        return payload

    async def simulate_watchdog_lost(self, carrier_id: str) -> dict:
        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver_id = carrier.paired_caregiver_id.value if carrier and carrier.paired_caregiver_id else None

        watchdog = await self.safety_repo.get_watchdog(carrier_id)
        if not watchdog:
            watchdog = HeartbeatWatchdog(
                carrier_id=carrier_id,
                last_heartbeat_at=datetime.now(timezone.utc) - timedelta(seconds=75),
                last_known_location=GeoCoordinate(-0.1807, -78.4678, "Parque La Carolina, Quito"),
                battery_percent=92,
            )
        else:
            watchdog.last_heartbeat_at = datetime.now(timezone.utc) - timedelta(seconds=75)

        alert = SafetyDomainService.evaluate_watchdog(watchdog, force_lost=True)
        await self.safety_repo.save_watchdog(watchdog)
        if alert:
            await self.safety_repo.save_alert(alert)
            await self.comm_repo.save_timeline_event(
                TimelineEvent(
                    event_id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
                    carrier_id=carrier_id,
                    category="watchdog",
                    title=alert.title,
                    detail=alert.description,
                    severity="warning",
                )
            )

        payload = {
            "carrier_id": carrier_id,
            "status": watchdog.status.value,
            "seconds_since_beat": watchdog.seconds_since_last_beat(),
            "battery_percent": watchdog.battery_percent,
            "last_location": {
                "latitude": watchdog.last_known_location.latitude,
                "longitude": watchdog.last_known_location.longitude,
                "label": watchdog.last_known_location.label,
            },
            "sms_fallback_sent": watchdog.sms_fallback_sent,
            "sms_fallback_message": watchdog.sms_fallback_message,
        }
        await self.realtime.broadcast_to_pair(
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            event_type="watchdog_alert",
            payload=payload,
        )
        return payload

    async def restore_watchdog_online(self, carrier_id: str) -> dict:
        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver_id = carrier.paired_caregiver_id.value if carrier and carrier.paired_caregiver_id else None
        watchdog = await self.safety_repo.get_watchdog(carrier_id)
        if not watchdog:
            watchdog = HeartbeatWatchdog(
                carrier_id=carrier_id,
                last_heartbeat_at=datetime.now(timezone.utc),
                last_known_location=GeoCoordinate(-0.1807, -78.4678, "Parque La Carolina, Quito"),
                battery_percent=92,
            )
        else:
            watchdog.last_heartbeat_at = datetime.now(timezone.utc)
        SafetyDomainService.evaluate_watchdog(watchdog, force_lost=False)
        await self.safety_repo.save_watchdog(watchdog)
        payload = {
            "carrier_id": carrier_id,
            "status": watchdog.status.value,
            "seconds_since_beat": 0,
            "battery_percent": watchdog.battery_percent,
            "last_location": {
                "latitude": watchdog.last_known_location.latitude,
                "longitude": watchdog.last_known_location.longitude,
                "label": watchdog.last_known_location.label,
            },
            "sms_fallback_sent": False,
            "sms_fallback_message": None,
        }
        await self.realtime.broadcast_to_pair(
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            event_type="watchdog_restored",
            payload=payload,
        )
        return payload
