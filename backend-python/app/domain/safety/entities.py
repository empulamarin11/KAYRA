from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Optional


class GeofenceRiskLevel(str, Enum):
    SAFE = "safe"
    CAUTION = "caution"
    DANGEROUS = "dangerous"


class WatchdogStatus(str, Enum):
    ONLINE = "online"
    WARNING = "warning"
    SIGNAL_LOST = "signal_lost"


class AlertSeverity(str, Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


@dataclass(frozen=True)
class GeoCoordinate:
    latitude: float
    longitude: float
    label: str = ""


@dataclass
class GeofenceZone:
    zone_id: str
    name: str
    center: GeoCoordinate
    radius_meters: float
    risk_level: GeofenceRiskLevel


@dataclass
class TelemetryReading:
    """IoT wristband reading from ESP32-C3 (MAX30102 + MPU-6050 + physical button)."""

    reading_id: str
    carrier_id: str
    heart_rate_bpm: int
    spo2_percent: float
    accel_magnitude_g: float
    fall_detected: bool
    panic_button_pressed: bool
    battery_percent: int
    location: GeoCoordinate
    steps_delta: int = 0
    recorded_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


@dataclass
class HeartbeatWatchdog:
    """
    Active 60-second heartbeat watchdog.
    If signal is cut for > 60 seconds, triggers an amber alert with last known location and SMS fallback.
    """

    carrier_id: str
    last_heartbeat_at: datetime
    last_known_location: GeoCoordinate
    battery_percent: int
    timeout_seconds: int = 60
    status: WatchdogStatus = WatchdogStatus.ONLINE
    sms_fallback_sent: bool = False
    sms_fallback_message: Optional[str] = None

    def seconds_since_last_beat(self, now: Optional[datetime] = None) -> int:
        ref = now or datetime.now(timezone.utc)
        last = self.last_heartbeat_at
        if last.tzinfo is None:
            last = last.replace(tzinfo=timezone.utc)
        return max(0, int((ref - last).total_seconds()))


@dataclass
class SafetyAlert:
    alert_id: str
    carrier_id: str
    alert_type: str  # fall_detected | danger_zone | watchdog_lost | panic_button | stealth_trigger
    severity: AlertSeverity
    title: str
    description: str
    location: GeoCoordinate
    requires_countdown_seconds: int = 0
    acknowledged: bool = False
    escalated_to_ecu911: bool = False
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
