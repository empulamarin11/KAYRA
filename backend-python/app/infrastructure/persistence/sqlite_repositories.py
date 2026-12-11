from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Optional
from sqlalchemy import delete, desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.ports.repositories import (
    CommunicationRepositoryPort,
    GamificationRepositoryPort,
    IdentityRepositoryPort,
    SafetyRepositoryPort,
    WellnessRepositoryPort,
)
from app.domain.communication.entities import (
    AffectionTouch,
    CareRequest,
    CareRequestStatus,
    CareRequestType,
    TimelineEvent,
)
from app.domain.wellness.gamification.entities import (
    BadgeMedal,
    CalmPoints,
    GamificationProfile,
    WeeklyChest,
)
from app.domain.identity.entities import Caregiver, Carrier, LopdpConsent, UniqueId
from app.domain.safety.entities import (
    AlertSeverity,
    GeoCoordinate,
    GeofenceRiskLevel,
    GeofenceZone,
    HeartbeatWatchdog,
    SafetyAlert,
    TelemetryReading,
    WatchdogStatus,
)
from app.domain.wellness.entities import (
    DailyWellnessSample,
    EmotionState,
    EmotionalCheckIn,
)
from app.infrastructure.persistence.models import (
    AffectionTouchModel,
    CareRequestModel,
    CaregiverModel,
    CarrierModel,
    EmotionalCheckInModel,
    GamificationProfileModel,
    GeofenceZoneModel,
    LopdpConsentModel,
    SafetyAlertModel,
    TelemetryReadingModel,
    TimelineEventModel,
    WatchdogModel,
    WellnessBaselineSampleModel,
)


class SqliteIdentityRepository(IdentityRepositoryPort):
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_carrier(self, carrier_id: str) -> Optional[Carrier]:
        row = await self.session.get(CarrierModel, carrier_id)
        if not row:
            return None
        consent = await self.get_consent(carrier_id)
        return Carrier(
            unique_id=UniqueId(row.unique_id),
            full_name=row.full_name,
            age=row.age,
            device_mac=row.device_mac,
            phone_number=row.phone_number,
            paired_caregiver_id=UniqueId(row.paired_caregiver_id) if row.paired_caregiver_id else None,
            consent=consent,
            avatar_initials=row.avatar_initials,
            created_at=row.created_at,
        )

    async def get_caregiver(self, caregiver_id: str) -> Optional[Caregiver]:
        row = await self.session.get(CaregiverModel, caregiver_id)
        if not row:
            return None
        carrier_ids = [UniqueId(cid) for cid in json.loads(row.paired_carrier_ids_json or "[]")]
        return Caregiver(
            unique_id=UniqueId(row.unique_id),
            full_name=row.full_name,
            relationship=row.relationship,
            phone_number=row.phone_number,
            paired_carrier_ids=carrier_ids,
            avatar_initials=row.avatar_initials,
            created_at=row.created_at,
        )

    async def list_all_ids(self) -> set[str]:
        res_carriers = await self.session.execute(select(CarrierModel.unique_id))
        res_caregivers = await self.session.execute(select(CaregiverModel.unique_id))
        return set(res_carriers.scalars().all()) | set(res_caregivers.scalars().all())

    async def save_carrier(self, carrier: Carrier) -> Carrier:
        row = await self.session.get(CarrierModel, carrier.unique_id.value)
        if not row:
            row = CarrierModel(unique_id=carrier.unique_id.value)
            self.session.add(row)
        row.full_name = carrier.full_name
        row.age = carrier.age
        row.device_mac = carrier.device_mac
        row.phone_number = carrier.phone_number
        row.paired_caregiver_id = (
            carrier.paired_caregiver_id.value if carrier.paired_caregiver_id else None
        )
        row.avatar_initials = carrier.avatar_initials
        await self.session.commit()
        return carrier

    async def save_caregiver(self, caregiver: Caregiver) -> Caregiver:
        row = await self.session.get(CaregiverModel, caregiver.unique_id.value)
        if not row:
            row = CaregiverModel(unique_id=caregiver.unique_id.value)
            self.session.add(row)
        row.full_name = caregiver.full_name
        row.relationship = caregiver.relationship
        row.phone_number = caregiver.phone_number
        row.paired_carrier_ids_json = json.dumps([c.value for c in caregiver.paired_carrier_ids])
        row.avatar_initials = caregiver.avatar_initials
        await self.session.commit()
        return caregiver

    async def get_consent(self, subject_id: str) -> Optional[LopdpConsent]:
        row = await self.session.get(LopdpConsentModel, subject_id)
        if not row:
            return None
        return LopdpConsent(
            consent_id=row.consent_id,
            subject_id=row.subject_id,
            share_realtime_location=row.share_realtime_location,
            share_biometrics_and_kawsay=row.share_biometrics_and_kawsay,
            emergency_ecu911_escalation=row.emergency_ecu911_escalation,
            sms_fallback_enabled=row.sms_fallback_enabled,
            updated_at=row.updated_at,
            revoked_at=row.revoked_at,
        )

    async def save_consent(self, consent: LopdpConsent) -> LopdpConsent:
        row = await self.session.get(LopdpConsentModel, consent.subject_id)
        if not row:
            row = LopdpConsentModel(subject_id=consent.subject_id, consent_id=consent.consent_id)
            self.session.add(row)
        row.consent_id = consent.consent_id
        row.share_realtime_location = consent.share_realtime_location
        row.share_biometrics_and_kawsay = consent.share_biometrics_and_kawsay
        row.emergency_ecu911_escalation = consent.emergency_ecu911_escalation
        row.sms_fallback_enabled = consent.sms_fallback_enabled
        row.updated_at = consent.updated_at
        row.revoked_at = consent.revoked_at
        await self.session.commit()
        return consent

    async def link_carrier_caregiver(self, carrier_id: str, caregiver_id: str) -> None:
        c_row = await self.session.get(CarrierModel, carrier_id)
        g_row = await self.session.get(CaregiverModel, caregiver_id)
        if c_row:
            c_row.paired_caregiver_id = caregiver_id
        if g_row:
            existing = json.loads(g_row.paired_carrier_ids_json or "[]")
            if carrier_id not in existing:
                existing.append(carrier_id)
            g_row.paired_carrier_ids_json = json.dumps(existing)
        await self.session.commit()


class SqliteSafetyRepository(SafetyRepositoryPort):
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def save_telemetry(self, reading: TelemetryReading) -> TelemetryReading:
        row = TelemetryReadingModel(
            reading_id=reading.reading_id,
            carrier_id=reading.carrier_id,
            heart_rate_bpm=reading.heart_rate_bpm,
            spo2_percent=reading.spo2_percent,
            accel_magnitude_g=reading.accel_magnitude_g,
            fall_detected=reading.fall_detected,
            panic_button_pressed=reading.panic_button_pressed,
            battery_percent=reading.battery_percent,
            latitude=reading.location.latitude,
            longitude=reading.location.longitude,
            location_label=reading.location.label,
            steps_delta=reading.steps_delta,
            recorded_at=reading.recorded_at,
        )
        self.session.add(row)
        await self.session.commit()
        return reading

    async def get_latest_telemetry(self, carrier_id: str) -> Optional[TelemetryReading]:
        stmt = (
            select(TelemetryReadingModel)
            .where(TelemetryReadingModel.carrier_id == carrier_id)
            .order_by(desc(TelemetryReadingModel.recorded_at))
            .limit(1)
        )
        res = await self.session.execute(stmt)
        row = res.scalar_one_or_none()
        if not row:
            return None
        return TelemetryReading(
            reading_id=row.reading_id,
            carrier_id=row.carrier_id,
            heart_rate_bpm=row.heart_rate_bpm,
            spo2_percent=row.spo2_percent,
            accel_magnitude_g=row.accel_magnitude_g,
            fall_detected=row.fall_detected,
            panic_button_pressed=row.panic_button_pressed,
            battery_percent=row.battery_percent,
            location=GeoCoordinate(row.latitude, row.longitude, row.location_label),
            steps_delta=row.steps_delta,
            recorded_at=row.recorded_at,
        )

    async def list_geofences(self) -> list[GeofenceZone]:
        res = await self.session.execute(select(GeofenceZoneModel))
        return [
            GeofenceZone(
                zone_id=r.zone_id,
                name=r.name,
                center=GeoCoordinate(r.latitude, r.longitude, r.name),
                radius_meters=r.radius_meters,
                risk_level=GeofenceRiskLevel(r.risk_level),
            )
            for r in res.scalars().all()
        ]

    async def save_geofences(self, zones: list[GeofenceZone]) -> None:
        for z in zones:
            row = await self.session.get(GeofenceZoneModel, z.zone_id)
            if not row:
                row = GeofenceZoneModel(zone_id=z.zone_id)
                self.session.add(row)
            row.name = z.name
            row.latitude = z.center.latitude
            row.longitude = z.center.longitude
            row.radius_meters = z.radius_meters
            row.risk_level = z.risk_level.value
        await self.session.commit()

    async def get_watchdog(self, carrier_id: str) -> Optional[HeartbeatWatchdog]:
        row = await self.session.get(WatchdogModel, carrier_id)
        if not row:
            return None
        return HeartbeatWatchdog(
            carrier_id=row.carrier_id,
            last_heartbeat_at=row.last_heartbeat_at,
            last_known_location=GeoCoordinate(row.latitude, row.longitude, row.location_label),
            battery_percent=row.battery_percent,
            timeout_seconds=row.timeout_seconds,
            status=WatchdogStatus(row.status),
            sms_fallback_sent=row.sms_fallback_sent,
            sms_fallback_message=row.sms_fallback_message,
        )

    async def save_watchdog(self, watchdog: HeartbeatWatchdog) -> HeartbeatWatchdog:
        row = await self.session.get(WatchdogModel, watchdog.carrier_id)
        if not row:
            row = WatchdogModel(carrier_id=watchdog.carrier_id)
            self.session.add(row)
        row.last_heartbeat_at = watchdog.last_heartbeat_at
        row.latitude = watchdog.last_known_location.latitude
        row.longitude = watchdog.last_known_location.longitude
        row.location_label = watchdog.last_known_location.label
        row.battery_percent = watchdog.battery_percent
        row.timeout_seconds = watchdog.timeout_seconds
        row.status = watchdog.status.value
        row.sms_fallback_sent = watchdog.sms_fallback_sent
        row.sms_fallback_message = watchdog.sms_fallback_message
        await self.session.commit()
        return watchdog

    async def save_alert(self, alert: SafetyAlert) -> SafetyAlert:
        row = SafetyAlertModel(
            alert_id=alert.alert_id,
            carrier_id=alert.carrier_id,
            alert_type=alert.alert_type,
            severity=alert.severity.value,
            title=alert.title,
            description=alert.description,
            latitude=alert.location.latitude,
            longitude=alert.location.longitude,
            location_label=alert.location.label,
            requires_countdown_seconds=alert.requires_countdown_seconds,
            acknowledged=alert.acknowledged,
            escalated_to_ecu911=alert.escalated_to_ecu911,
            created_at=alert.created_at,
        )
        self.session.add(row)
        await self.session.commit()
        return alert

    async def list_alerts(self, carrier_id: str, limit: int = 20) -> list[SafetyAlert]:
        stmt = (
            select(SafetyAlertModel)
            .where(SafetyAlertModel.carrier_id == carrier_id)
            .order_by(desc(SafetyAlertModel.created_at))
            .limit(limit)
        )
        res = await self.session.execute(stmt)
        return [
            SafetyAlert(
                alert_id=r.alert_id,
                carrier_id=r.carrier_id,
                alert_type=r.alert_type,
                severity=AlertSeverity(r.severity),
                title=r.title,
                description=r.description,
                location=GeoCoordinate(r.latitude, r.longitude, r.location_label),
                requires_countdown_seconds=r.requires_countdown_seconds,
                acknowledged=r.acknowledged,
                escalated_to_ecu911=r.escalated_to_ecu911,
                created_at=r.created_at,
            )
            for r in res.scalars().all()
        ]


class SqliteWellnessRepository(WellnessRepositoryPort):
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_baseline_samples(self, carrier_id: str) -> list[DailyWellnessSample]:
        stmt = (
            select(WellnessBaselineSampleModel)
            .where(WellnessBaselineSampleModel.carrier_id == carrier_id)
            .order_by(WellnessBaselineSampleModel.day_index.asc())
        )
        res = await self.session.execute(stmt)
        return [
            DailyWellnessSample(
                day_index=r.day_index,
                sleep_hours=r.sleep_hours,
                resting_hr_bpm=r.resting_hr_bpm,
                mobility_score=r.mobility_score,
                recorded_at=r.recorded_at,
            )
            for r in res.scalars().all()
        ]

    async def save_baseline_samples(
        self, carrier_id: str, samples: list[DailyWellnessSample]
    ) -> None:
        await self.session.execute(
            delete(WellnessBaselineSampleModel).where(
                WellnessBaselineSampleModel.carrier_id == carrier_id
            )
        )
        for s in samples:
            self.session.add(
                WellnessBaselineSampleModel(
                    carrier_id=carrier_id,
                    day_index=s.day_index,
                    sleep_hours=s.sleep_hours,
                    resting_hr_bpm=s.resting_hr_bpm,
                    mobility_score=s.mobility_score,
                    recorded_at=s.recorded_at,
                )
            )
        await self.session.commit()

    async def save_checkin(self, checkin: EmotionalCheckIn) -> EmotionalCheckIn:
        self.session.add(
            EmotionalCheckInModel(
                checkin_id=checkin.checkin_id,
                carrier_id=checkin.carrier_id,
                emotion=checkin.emotion.value,
                points_awarded=checkin.points_awarded,
                note=checkin.note,
                created_at=checkin.created_at,
            )
        )
        await self.session.commit()
        return checkin

    async def get_latest_checkin(self, carrier_id: str) -> Optional[EmotionalCheckIn]:
        stmt = (
            select(EmotionalCheckInModel)
            .where(EmotionalCheckInModel.carrier_id == carrier_id)
            .order_by(desc(EmotionalCheckInModel.created_at))
            .limit(1)
        )
        res = await self.session.execute(stmt)
        row = res.scalar_one_or_none()
        if not row:
            return None
        return EmotionalCheckIn(
            checkin_id=row.checkin_id,
            carrier_id=row.carrier_id,
            emotion=EmotionState(row.emotion),
            points_awarded=row.points_awarded,
            note=row.note,
            created_at=row.created_at,
        )


class SqliteGamificationRepository(GamificationRepositoryPort):
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_profile(self, carrier_id: str) -> Optional[GamificationProfile]:
        row = await self.session.get(GamificationProfileModel, carrier_id)
        if not row:
            return None
        badges = [
            BadgeMedal(
                badge_id=b["badge_id"],
                title=b["title"],
                description=b["description"],
                emoji=b["emoji"],
                unlocked=b["unlocked"],
            )
            for b in json.loads(row.badges_json or "[]")
        ]
        return GamificationProfile(
            carrier_id=row.carrier_id,
            points=CalmPoints(total=row.calm_points, weekly_goal=row.weekly_goal),
            streak_days=row.streak_days,
            chest=WeeklyChest(
                goal_points=row.weekly_goal,
                unlocked=row.chest_unlocked,
                opened=row.chest_opened,
            ),
            badges=badges,
            breathing_sessions_completed=row.breathing_sessions_completed,
            updated_at=row.updated_at,
        )

    async def save_profile(self, profile: GamificationProfile) -> GamificationProfile:
        row = await self.session.get(GamificationProfileModel, profile.carrier_id)
        if not row:
            row = GamificationProfileModel(carrier_id=profile.carrier_id)
            self.session.add(row)
        row.calm_points = profile.points.total
        row.weekly_goal = profile.points.weekly_goal
        row.streak_days = profile.streak_days
        row.chest_unlocked = profile.chest.unlocked
        row.chest_opened = profile.chest.opened
        row.breathing_sessions_completed = profile.breathing_sessions_completed
        row.badges_json = json.dumps(
            [
                {
                    "badge_id": b.badge_id,
                    "title": b.title,
                    "description": b.description,
                    "emoji": b.emoji,
                    "unlocked": b.unlocked,
                }
                for b in profile.badges
            ]
        )
        row.updated_at = profile.updated_at
        await self.session.commit()
        return profile


class SqliteCommunicationRepository(CommunicationRepositoryPort):
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def save_care_request(self, request: CareRequest) -> CareRequest:
        self.session.add(
            CareRequestModel(
                request_id=request.request_id,
                carrier_id=request.carrier_id,
                caregiver_id=request.caregiver_id,
                request_type=request.request_type.value,
                title=request.title,
                message=request.message,
                latitude=request.latitude,
                longitude=request.longitude,
                location_label=request.location_label,
                status=request.status.value,
                created_at=request.created_at,
                acknowledged_at=request.acknowledged_at,
            )
        )
        await self.session.commit()
        return request

    async def get_care_request(self, request_id: str) -> Optional[CareRequest]:
        row = await self.session.get(CareRequestModel, request_id)
        if not row:
            return None
        return CareRequest(
            request_id=row.request_id,
            carrier_id=row.carrier_id,
            caregiver_id=row.caregiver_id,
            request_type=CareRequestType(row.request_type),
            title=row.title,
            message=row.message,
            latitude=row.latitude,
            longitude=row.longitude,
            location_label=row.location_label,
            status=CareRequestStatus(row.status),
            created_at=row.created_at,
            acknowledged_at=row.acknowledged_at,
        )

    async def update_care_request_status(
        self, request_id: str, status: CareRequestStatus
    ) -> Optional[CareRequest]:
        row = await self.session.get(CareRequestModel, request_id)
        if not row:
            return None
        row.status = status.value
        row.acknowledged_at = datetime.now(timezone.utc)
        await self.session.commit()
        return await self.get_care_request(request_id)

    async def list_care_requests(self, carrier_id: str, limit: int = 20) -> list[CareRequest]:
        stmt = (
            select(CareRequestModel)
            .where(CareRequestModel.carrier_id == carrier_id)
            .order_by(desc(CareRequestModel.created_at))
            .limit(limit)
        )
        res = await self.session.execute(stmt)
        return [
            CareRequest(
                request_id=r.request_id,
                carrier_id=r.carrier_id,
                caregiver_id=r.caregiver_id,
                request_type=CareRequestType(r.request_type),
                title=r.title,
                message=r.message,
                latitude=r.latitude,
                longitude=r.longitude,
                location_label=r.location_label,
                status=CareRequestStatus(r.status),
                created_at=r.created_at,
                acknowledged_at=r.acknowledged_at,
            )
            for r in res.scalars().all()
        ]

    async def save_affection_touch(self, touch: AffectionTouch) -> AffectionTouch:
        self.session.add(
            AffectionTouchModel(
                touch_id=touch.touch_id,
                from_caregiver_id=touch.from_caregiver_id,
                to_carrier_id=touch.to_carrier_id,
                message=touch.message,
                vibration_pattern=touch.vibration_pattern,
                delivered=touch.delivered,
                created_at=touch.created_at,
            )
        )
        await self.session.commit()
        return touch

    async def save_timeline_event(self, event: TimelineEvent) -> TimelineEvent:
        self.session.add(
            TimelineEventModel(
                event_id=event.event_id,
                carrier_id=event.carrier_id,
                category=event.category,
                title=event.title,
                detail=event.detail,
                severity=event.severity,
                created_at=event.created_at,
            )
        )
        await self.session.commit()
        return event

    async def list_timeline_events(self, carrier_id: str, limit: int = 30) -> list[TimelineEvent]:
        stmt = (
            select(TimelineEventModel)
            .where(TimelineEventModel.carrier_id == carrier_id)
            .order_by(desc(TimelineEventModel.created_at))
            .limit(limit)
        )
        res = await self.session.execute(stmt)
        return [
            TimelineEvent(
                event_id=r.event_id,
                carrier_id=r.carrier_id,
                category=r.category,
                title=r.title,
                detail=r.detail,
                severity=r.severity,
                created_at=r.created_at,
            )
            for r in res.scalars().all()
        ]
