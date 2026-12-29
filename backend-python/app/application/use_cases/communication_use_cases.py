from __future__ import annotations

import uuid

from app.application.ports.realtime import RealtimePublisherPort
from app.application.ports.repositories import (
    CommunicationRepositoryPort,
    GamificationRepositoryPort,
    IdentityRepositoryPort,
    SafetyRepositoryPort,
    WellnessRepositoryPort,
)
from app.domain.communication.entities import (
    CareRequestStatus,
    CareRequestType,
    TimelineEvent,
)
from app.domain.communication.services import CommunicationDomainService
from app.domain.wellness.services import WellnessDomainService


class CommunicationUseCases:
    def __init__(
        self,
        comm_repo: CommunicationRepositoryPort,
        identity_repo: IdentityRepositoryPort,
        safety_repo: SafetyRepositoryPort,
        wellness_repo: WellnessRepositoryPort,
        gamification_repo: GamificationRepositoryPort,
        realtime: RealtimePublisherPort,
    ) -> None:
        self.comm_repo = comm_repo
        self.identity_repo = identity_repo
        self.safety_repo = safety_repo
        self.wellness_repo = wellness_repo
        self.gamification_repo = gamification_repo
        self.realtime = realtime

    async def send_care_request(
            self,
            *,
            carrier_id: str,
            request_type: CareRequestType,
            latitude: float | None = None,
            longitude: float | None = None,
            location_label: str | None = None,
            note: str | None = None,
    ) -> dict:
        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver_id = (
            carrier.paired_caregiver_id.value if carrier and carrier.paired_caregiver_id else "FAM-3018"
        )
        latest_tel = await self.safety_repo.get_latest_telemetry(carrier_id)
        lat = latitude if latitude is not None else (latest_tel.location.latitude if latest_tel else -0.1807)
        lon = longitude if longitude is not None else (latest_tel.location.longitude if latest_tel else -78.4678)
        label = location_label or (latest_tel.location.label if latest_tel else "Parque La Carolina, Quito")

        req = CommunicationDomainService.create_care_request(
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            request_type=request_type,
            latitude=lat,
            longitude=lon,
            location_label=label,
        )
        await self.comm_repo.save_care_request(req)
        await self.comm_repo.save_timeline_event(
            TimelineEvent(
                event_id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
                carrier_id=carrier_id,
                category="communication",
                title=req.title,
                detail=req.message,
                severity="critical" if request_type == CareRequestType.NEED_TO_TALK else "info",
            )
        )

        payload = {
            "request_id": req.request_id,
            "carrier_id": req.carrier_id,
            "caregiver_id": req.caregiver_id,
            "request_type": req.request_type.value,
            "title": req.title,
            "message": req.message,
            "latitude": req.latitude,
            "longitude": req.longitude,
            "location_label": req.location_label,
            "status": req.status.value,
            "created_at": req.created_at.isoformat(),
        }
        await self.realtime.broadcast_to_pair(
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            event_type="care_request_created",
            payload=payload,
        )
        return payload

    async def update_request_status(self, request_id: str, status: CareRequestStatus) -> dict:
        req = await self.comm_repo.update_care_request_status(request_id, status)
        if not req:
            raise ValueError(f"Solicitud {request_id} no encontrada.")
        payload = {
            "request_id": req.request_id,
            "carrier_id": req.carrier_id,
            "caregiver_id": req.caregiver_id,
            "status": req.status.value,
        }
        await self.realtime.broadcast_to_pair(
            carrier_id=req.carrier_id,
            caregiver_id=req.caregiver_id,
            event_type="care_request_updated",
            payload=payload,
        )
        return payload

    async def send_affection_touch(
        self,
        *,
        from_caregiver_id: str,
        to_carrier_id: str,
        message: str = "Toque de cariño 💚 Estoy contigo",
    ) -> dict:
        touch = CommunicationDomainService.create_affection_touch(
            from_caregiver_id=from_caregiver_id,
            to_carrier_id=to_carrier_id,
            message=message,
        )
        await self.comm_repo.save_affection_touch(touch)
        await self.comm_repo.save_timeline_event(
            TimelineEvent(
                event_id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
                carrier_id=to_carrier_id,
                category="communication",
                title="Toque de cariño enviado 💚",
                detail="Vibración suave activada en la pulsera RIKUY.",
                severity="positive",
            )
        )
        payload = {
            "touch_id": touch.touch_id,
            "from_caregiver_id": touch.from_caregiver_id,
            "to_carrier_id": touch.to_carrier_id,
            "message": touch.message,
            "vibration_pattern": touch.vibration_pattern,
            "created_at": touch.created_at.isoformat(),
        }
        await self.realtime.broadcast_to_pair(
            carrier_id=to_carrier_id,
            caregiver_id=from_caregiver_id,
            event_type="affection_touch",
            payload=payload,
        )
        return payload

    async def get_sync_snapshot(self, unique_id: str) -> dict:
        """Returns unified synchronized state for either Carrier (RKY-XXXX) or Caregiver (FAM-XXXX)."""
        if unique_id.startswith("FAM-"):
            caregiver = await self.identity_repo.get_caregiver(unique_id)
            carrier_id = (
                caregiver.paired_carrier_ids[0].value
                if caregiver and caregiver.paired_carrier_ids
                else "RKY-7429"
            )
        else:
            carrier_id = unique_id

        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver = (
            await self.identity_repo.get_caregiver(carrier.paired_caregiver_id.value)
            if carrier and carrier.paired_caregiver_id
            else None
        )
        consent = await self.identity_repo.get_consent(carrier_id)
        telemetry = await self.safety_repo.get_latest_telemetry(carrier_id)
        watchdog = await self.safety_repo.get_watchdog(carrier_id)
        zones = await self.safety_repo.list_geofences()
        alerts = await self.safety_repo.list_alerts(carrier_id)
        requests = await self.comm_repo.list_care_requests(carrier_id)
        timeline = await self.comm_repo.list_timeline_events(carrier_id)
        latest_checkin = await self.wellness_repo.get_latest_checkin(carrier_id)
        samples = await self.wellness_repo.get_baseline_samples(carrier_id)
        gamification = await self.gamification_repo.get_profile(carrier_id)

        deviation_dict = None
        if samples:
            baseline = WellnessDomainService.build_baseline(carrier_id, samples)
            latest_s = samples[-1]
            rep = WellnessDomainService.evaluate_deviation(
                baseline, latest_s.sleep_hours, latest_s.resting_hr_bpm, latest_s.mobility_score
            )
            deviation_dict = {
                "sleep_mean_hours": round(baseline.sleep_mean, 1),
                "hr_mean_bpm": round(baseline.hr_mean, 1),
                "cosine_similarity": rep.cosine_similarity,
                "status": rep.status,
                "headline": rep.headline,
                "recommendation": rep.recommendation,
                "suggested_channel": rep.suggested_channel.value,
            }

        return {
            "carrier": {
                "unique_id": carrier.unique_id.value if carrier else carrier_id,
                "full_name": carrier.full_name if carrier else "Camila",
                "device_mac": carrier.device_mac if carrier else "C3:9A:4B:74:29:01",
            },
            "caregiver": {
                "unique_id": caregiver.unique_id.value if caregiver else "FAM-3018",
                "full_name": caregiver.full_name if caregiver else "Mamá Elena",
                "relationship": caregiver.relationship if caregiver else "Madre",
            },
            # LOPDP: sin un consentimiento registrado no se presume ningún permiso.
            "consent": {
                "share_realtime_location": consent.share_realtime_location if consent else False,
                "share_biometrics_and_kawsay": consent.share_biometrics_and_kawsay if consent else False,
                "emergency_ecu911_escalation": consent.emergency_ecu911_escalation if consent else False,
                "sms_fallback_enabled": consent.sms_fallback_enabled if consent else False,
                "is_active": consent.is_active if consent else False,
            },
            "telemetry": {
                "heart_rate_bpm": telemetry.heart_rate_bpm if telemetry else 78,
                "spo2_percent": telemetry.spo2_percent if telemetry else 98.0,
                "battery_percent": telemetry.battery_percent if telemetry else 92,
                "latitude": telemetry.location.latitude if telemetry else -0.1807,
                "longitude": telemetry.location.longitude if telemetry else -78.4678,
                "location_label": telemetry.location.label if telemetry else "Parque La Carolina, Quito",
                "recorded_at": telemetry.recorded_at.isoformat() if telemetry else None,
            },
            "watchdog": {
                "status": watchdog.status.value if watchdog else "online",
                "seconds_since_beat": watchdog.seconds_since_last_beat() if watchdog else 12,
                "battery_percent": watchdog.battery_percent if watchdog else 92,
                "sms_fallback_sent": watchdog.sms_fallback_sent if watchdog else False,
                "sms_fallback_message": watchdog.sms_fallback_message if watchdog else None,
                "last_location": {
                    "latitude": watchdog.last_known_location.latitude if watchdog else -0.1807,
                    "longitude": watchdog.last_known_location.longitude if watchdog else -78.4678,
                    "label": watchdog.last_known_location.label if watchdog else "Parque La Carolina, Quito",
                },
            },
            "geofences": [
                {
                    "zone_id": z.zone_id,
                    "name": z.name,
                    "latitude": z.center.latitude,
                    "longitude": z.center.longitude,
                    "radius_meters": z.radius_meters,
                    "risk_level": z.risk_level.value,
                }
                for z in zones
            ],
            "latest_emotion": latest_checkin.emotion.value if latest_checkin else "Tranquila",
            "kawsay": deviation_dict,
            "gamification": {
                "calm_points": gamification.points.total if gamification else 260,
                "weekly_goal": gamification.points.weekly_goal if gamification else 300,
                "streak_days": gamification.streak_days if gamification else 6,
                "chest_unlocked": gamification.chest.unlocked if gamification else False,
                "chest_opened": gamification.chest.opened if gamification else False,
                "badges": [
                    {
                        "badge_id": b.badge_id,
                        "title": b.title,
                        "description": b.description,
                        "emoji": b.emoji,
                        "unlocked": b.unlocked,
                    }
                    for b in (gamification.badges if gamification else [])
                ],
            },
            "care_requests": [
                {
                    "request_id": r.request_id,
                    "carrier_id": r.carrier_id,
                    "caregiver_id": r.caregiver_id,
                    "request_type": r.request_type.value,
                    "title": r.title,
                    "message": r.message,
                    "latitude": r.latitude,
                    "longitude": r.longitude,
                    "location_label": r.location_label,
                    "status": r.status.value,
                    "created_at": r.created_at.isoformat(),
                }
                for r in requests
            ],
            "alerts": [
                {
                    "alert_id": a.alert_id,
                    "alert_type": a.alert_type,
                    "severity": a.severity.value,
                    "title": a.title,
                    "description": a.description,
                    "requires_countdown_seconds": a.requires_countdown_seconds,
                    "created_at": a.created_at.isoformat(),
                }
                for a in alerts
            ],
            "timeline": [
                {
                    "event_id": e.event_id,
                    "category": e.category,
                    "title": e.title,
                    "detail": e.detail,
                    "severity": e.severity,
                    "created_at": e.created_at.isoformat(),
                }
                for e in timeline
            ],
        }
