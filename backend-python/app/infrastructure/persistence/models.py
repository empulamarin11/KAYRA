from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text, text
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.persistence.database import Base
from pgvector.sqlalchemy import Vector

def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# =====================================================================
# MODELOS LEGADOS (primero: sqlite_repositories.py y seed.py)
# =====================================================================


class CarrierModel(Base):
    __tablename__ = "carriers"

    unique_id: Mapped[str] = mapped_column(String(16), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120))
    age: Mapped[int] = mapped_column(Integer, default=19)
    device_mac: Mapped[str] = mapped_column(String(32))
    phone_number: Mapped[str] = mapped_column(String(32))
    paired_caregiver_id: Mapped[str | None] = mapped_column(String(16), nullable=True)
    avatar_initials: Mapped[str] = mapped_column(String(4), default="C")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class CaregiverModel(Base):
    __tablename__ = "caregivers"

    unique_id: Mapped[str] = mapped_column(String(16), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120))
    relationship: Mapped[str] = mapped_column(String(64), default="Madre")
    phone_number: Mapped[str] = mapped_column(String(32))
    paired_carrier_ids_json: Mapped[str] = mapped_column(Text, default="[]")
    avatar_initials: Mapped[str] = mapped_column(String(4), default="ME")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class LopdpConsentModel(Base):
    __tablename__ = "lopdp_consent_legacy"

    subject_id: Mapped[str] = mapped_column(String(16), primary_key=True)
    consent_id: Mapped[str] = mapped_column(String(32))
    share_realtime_location: Mapped[bool] = mapped_column(Boolean, default=True)
    share_biometrics_and_kawsay: Mapped[bool] = mapped_column(Boolean, default=True)
    emergency_ecu911_escalation: Mapped[bool] = mapped_column(Boolean, default=True)
    sms_fallback_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class TelemetryReadingModel(Base):
    __tablename__ = "telemetry_readings"

    reading_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    carrier_id: Mapped[str] = mapped_column(String(16), index=True)
    heart_rate_bpm: Mapped[int] = mapped_column(Integer)
    spo2_percent: Mapped[float] = mapped_column(Float)
    accel_magnitude_g: Mapped[float] = mapped_column(Float)
    fall_detected: Mapped[bool] = mapped_column(Boolean, default=False)
    panic_button_pressed: Mapped[bool] = mapped_column(Boolean, default=False)
    battery_percent: Mapped[int] = mapped_column(Integer)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    location_label: Mapped[str] = mapped_column(String(160), default="")
    steps_delta: Mapped[int] = mapped_column(Integer, default=0)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)


class GeofenceZoneModel(Base):
    __tablename__ = "geofence_zones"

    zone_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    radius_meters: Mapped[float] = mapped_column(Float)
    risk_level: Mapped[str] = mapped_column(String(24))


class WatchdogModel(Base):
    __tablename__ = "watchdogs"

    carrier_id: Mapped[str] = mapped_column(String(16), primary_key=True)
    last_heartbeat_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    location_label: Mapped[str] = mapped_column(String(160), default="")
    battery_percent: Mapped[int] = mapped_column(Integer, default=92)
    timeout_seconds: Mapped[int] = mapped_column(Integer, default=60)
    status: Mapped[str] = mapped_column(String(24), default="online")
    sms_fallback_sent: Mapped[bool] = mapped_column(Boolean, default=False)
    sms_fallback_message: Mapped[str | None] = mapped_column(Text, nullable=True)


class SafetyAlertModel(Base):
    __tablename__ = "safety_alerts"

    alert_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    carrier_id: Mapped[str] = mapped_column(String(16), index=True)
    alert_type: Mapped[str] = mapped_column(String(32))
    severity: Mapped[str] = mapped_column(String(16))
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    location_label: Mapped[str] = mapped_column(String(160), default="")
    requires_countdown_seconds: Mapped[int] = mapped_column(Integer, default=0)
    acknowledged: Mapped[bool] = mapped_column(Boolean, default=False)
    escalated_to_ecu911: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)


class WellnessBaselineSampleModel(Base):
    __tablename__ = "wellness_baseline_samples"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    carrier_id: Mapped[str] = mapped_column(String(16), index=True)
    day_index: Mapped[int] = mapped_column(Integer)
    sleep_hours: Mapped[float] = mapped_column(Float)
    resting_hr_bpm: Mapped[float] = mapped_column(Float)
    mobility_score: Mapped[float] = mapped_column(Float)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class EmotionalCheckInModel(Base):
    __tablename__ = "emotional_checkins"

    checkin_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    carrier_id: Mapped[str] = mapped_column(String(16), index=True)
    emotion: Mapped[str] = mapped_column(String(48))
    points_awarded: Mapped[int] = mapped_column(Integer, default=20)
    note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)


class GamificationProfileModel(Base):
    __tablename__ = "gamification_profiles"

    carrier_id: Mapped[str] = mapped_column(String(16), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=True,
    )
    calm_points: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    weekly_goal: Mapped[int] = mapped_column(Integer, default=300, server_default=text("300"))
    streak_days: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    chest_unlocked: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    chest_opened: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    badges_json: Mapped[str] = mapped_column(Text, default="[]", server_default=text("'[]'"))
    breathing_sessions_completed: Mapped[int] = mapped_column(
        Integer, default=0, server_default=text("0")
    )
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class CareRequestModel(Base):
    __tablename__ = "care_requests"

    request_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    carrier_id: Mapped[str] = mapped_column(String(16), index=True)
    caregiver_id: Mapped[str] = mapped_column(String(16), index=True)
    request_type: Mapped[str] = mapped_column(String(32))
    title: Mapped[str] = mapped_column(String(160))
    message: Mapped[str] = mapped_column(Text)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    location_label: Mapped[str] = mapped_column(String(160))
    status: Mapped[str] = mapped_column(String(24), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)
    acknowledged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class AffectionTouchModel(Base):
    __tablename__ = "affection_touches"

    touch_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    from_caregiver_id: Mapped[str] = mapped_column(String(16))
    to_carrier_id: Mapped[str] = mapped_column(String(16), index=True)
    message: Mapped[str] = mapped_column(String(160))
    vibration_pattern: Mapped[str] = mapped_column(String(48))
    delivered: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class TimelineEventModel(Base):
    __tablename__ = "timeline_events"

    event_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    carrier_id: Mapped[str] = mapped_column(String(16), index=True)
    category: Mapped[str] = mapped_column(String(32))
    title: Mapped[str] = mapped_column(String(160))
    detail: Mapped[str] = mapped_column(Text)
    severity: Mapped[str] = mapped_column(String(24), default="info")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)


class LinkInvitationModel(Base):
    __tablename__ = "link_invitations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    inviter_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    invitee_user_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True
    )
    code: Mapped[str] = mapped_column(String(24), index=True)
    status: Mapped[str] = mapped_column(String(24), default="PENDING")
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

class CareLinkModel(Base):
    __tablename__ = "care_links"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    carrier_user_id: Mapped[str] = mapped_column(String(36), index=True)
    caregiver_user_id: Mapped[str] = mapped_column(String(36), index=True)
    status: Mapped[str] = mapped_column(String(24), default="ACTIVE")
    share_realtime_location: Mapped[bool] = mapped_column(Boolean, default=False)
    share_biometrics_and_kawsay: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class UserNotificationModel(Base):
    __tablename__ = "user_notifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    recipient_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    actor_user_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    kind: Mapped[str] = mapped_column(String(32), index=True)
    reference_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    title: Mapped[str] = mapped_column(String(160))
    body: Mapped[str] = mapped_column(Text, default="", server_default=text("''"))
    is_read: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false"), index=True
    )
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)


# =====================================================================
# MODELOS NUEVOS (después: usuarios + LOPDP aparte + voz/embeddings)
# =====================================================================


class AuthUserModel(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    link_code: Mapped[str] = mapped_column(String(16), unique=True, index=True)
    username: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    first_name: Mapped[str] = mapped_column(String(80))
    last_name: Mapped[str] = mapped_column(String(80))
    national_id: Mapped[str] = mapped_column(String(20), default="")
    national_id_masked: Mapped[str] = mapped_column(String(20), default="")
    phone_number: Mapped[str] = mapped_column(String(32), default="")
    password_hash: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class LopdpConsentRecordModel(Base):
    __tablename__ = "lopdp_consents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
    )
    accepted: Mapped[bool] = mapped_column(Boolean, default=False)
    policy_version: Mapped[str] = mapped_column(String(24), default="v1")
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

EMBEDDING_DIM = 3072

class VoiceSessionModel(Base):
    __tablename__ = "voice_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
    )
    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, index=True
    )
    transcript: Mapped[str] = mapped_column(Text)
    assistant_reply: Mapped[str] = mapped_column(Text)
    detected_mood: Mapped[str] = mapped_column(String(48), default="neutral")
    ui_gesture: Mapped[str] = mapped_column(String(32), default="none")
    risk_level: Mapped[str] = mapped_column(String(16), default="none", index=True)
    relapse_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    relapse_detected: Mapped[bool] = mapped_column(Boolean, default=False)
    alert_sent: Mapped[bool] = mapped_column(Boolean, default=False)
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM), nullable=True)
    embedding_json: Mapped[list[float] | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, index=True
    )


VoiceCheckInModel = VoiceSessionModel