from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Optional


class CareRequestType(str, Enum):
    NEED_TO_TALK = "need_to_talk"  # "Mamá, necesito hablar"
    ACCOMPANY_ROUTE = "accompany_route"  # "Mamá, voy por acá · Acompáñeme"


class CareRequestStatus(str, Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    IN_CALL = "in_call"
    COMPLETED = "completed"


@dataclass
class AffectionTouch:
    """Gentle vibration pulse sent by Caregiver to Carrier's ESP32-C3 wristband."""

    touch_id: str
    from_caregiver_id: str
    to_carrier_id: str
    message: str = "Toque de cariño 💚 Estoy contigo"
    vibration_pattern: str = "gentle_double_pulse"
    delivered: bool = True
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


@dataclass
class CareRequest:
    request_id: str
    carrier_id: str
    caregiver_id: str
    request_type: CareRequestType
    title: str
    message: str
    latitude: float
    longitude: float
    location_label: str
    status: CareRequestStatus = CareRequestStatus.PENDING
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    acknowledged_at: Optional[datetime] = None


@dataclass
class TimelineEvent:
    event_id: str
    carrier_id: str
    category: str  # safety | wellness | communication | gamification | watchdog
    title: str
    detail: str
    severity: str = "info"  # info | positive | warning | critical
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
