from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum


class EmotionState(str, Enum):
    CALM = "Tranquila"
    ENERGETIC = "Con energía"
    TIRED = "Cansada"
    NEED_TO_TALK = "Quiero hablar"


class SupportChannel(str, Enum):
    NONE = "none"
    FAMILY_CHECKIN = "family_checkin"
    LINE_171_OP6 = "linea_171_op6"
    ECU_911 = "ecu_911"


@dataclass
class DailyWellnessSample:
    """Daily biometric & behavioral summary used for the 7-day KawsayBaseline."""

    day_index: int  # 1..7
    sleep_hours: float
    resting_hr_bpm: float
    mobility_score: float  # 0..100 normalized movement / social outing index
    recorded_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


@dataclass
class KawsayBaseline:
    """7-day personal behavioral baseline: sleep hours, resting heart rate, and mobility."""

    carrier_id: str
    samples: list[DailyWellnessSample]
    sleep_mean: float
    sleep_std: float
    hr_mean: float
    hr_std: float
    mobility_mean: float
    mobility_std: float
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


@dataclass
class EmotionalCheckIn:
    checkin_id: str
    carrier_id: str
    emotion: EmotionState
    points_awarded: int = 20
    note: str = ""
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


@dataclass
class WellnessDeviationReport:
    carrier_id: str
    cosine_similarity: float
    z_score_sleep: float
    z_score_hr: float
    z_score_mobility: float
    composite_deviation_score: float
    status: str  # "stable" | "mild_shift" | "significant_deviation"
    headline: str
    recommendation: str
    suggested_channel: SupportChannel
    latest_sleep_hours: float
    latest_resting_hr: float
    latest_mobility_score: float
    evaluated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
