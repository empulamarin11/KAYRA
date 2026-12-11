from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Optional

from app.domain.communication.entities import (
    AffectionTouch,
    CareRequest,
    CareRequestStatus,
    TimelineEvent,
)
from app.domain.wellness.gamification.entities import GamificationProfile
from app.domain.identity.entities import Caregiver, Carrier, LopdpConsent
from app.domain.safety.entities import (
    GeofenceZone,
    HeartbeatWatchdog,
    SafetyAlert,
    TelemetryReading,
)
from app.domain.wellness.entities import (
    DailyWellnessSample,
    EmotionalCheckIn,
    KawsayBaseline,
)


class IdentityRepositoryPort(ABC):
    """Port for Identity persistence. Swap SQLite adapter for PostgreSQL adapter without touching use cases."""

    @abstractmethod
    async def get_carrier(self, carrier_id: str) -> Optional[Carrier]: ...

    @abstractmethod
    async def get_caregiver(self, caregiver_id: str) -> Optional[Caregiver]: ...

    @abstractmethod
    async def list_all_ids(self) -> set[str]: ...

    @abstractmethod
    async def save_carrier(self, carrier: Carrier) -> Carrier: ...

    @abstractmethod
    async def save_caregiver(self, caregiver: Caregiver) -> Caregiver: ...

    @abstractmethod
    async def get_consent(self, subject_id: str) -> Optional[LopdpConsent]: ...

    @abstractmethod
    async def save_consent(self, consent: LopdpConsent) -> LopdpConsent: ...

    @abstractmethod
    async def link_carrier_caregiver(self, carrier_id: str, caregiver_id: str) -> None: ...


class SafetyRepositoryPort(ABC):
    """Port for RIKUY telemetry, geofences, Watchdog, and alerts (PostGIS-ready)."""

    @abstractmethod
    async def save_telemetry(self, reading: TelemetryReading) -> TelemetryReading: ...

    @abstractmethod
    async def get_latest_telemetry(self, carrier_id: str) -> Optional[TelemetryReading]: ...

    @abstractmethod
    async def list_geofences(self) -> list[GeofenceZone]: ...

    @abstractmethod
    async def save_geofences(self, zones: list[GeofenceZone]) -> None: ...

    @abstractmethod
    async def get_watchdog(self, carrier_id: str) -> Optional[HeartbeatWatchdog]: ...

    @abstractmethod
    async def save_watchdog(self, watchdog: HeartbeatWatchdog) -> HeartbeatWatchdog: ...

    @abstractmethod
    async def save_alert(self, alert: SafetyAlert) -> SafetyAlert: ...

    @abstractmethod
    async def list_alerts(self, carrier_id: str, limit: int = 20) -> list[SafetyAlert]: ...


class WellnessRepositoryPort(ABC):
    """Port for KAWSAY 7-day baseline vectors & emotional check-ins (pgvector-ready)."""

    @abstractmethod
    async def get_baseline_samples(self, carrier_id: str) -> list[DailyWellnessSample]: ...

    @abstractmethod
    async def save_baseline_samples(
        self, carrier_id: str, samples: list[DailyWellnessSample]
    ) -> None: ...

    @abstractmethod
    async def save_checkin(self, checkin: EmotionalCheckIn) -> EmotionalCheckIn: ...

    @abstractmethod
    async def get_latest_checkin(self, carrier_id: str) -> Optional[EmotionalCheckIn]: ...


class GamificationRepositoryPort(ABC):
    """Port for CalmPoints, badges, streaks, and WeeklyChest."""

    @abstractmethod
    async def get_profile(self, carrier_id: str) -> Optional[GamificationProfile]: ...

    @abstractmethod
    async def save_profile(self, profile: GamificationProfile) -> GamificationProfile: ...


class CommunicationRepositoryPort(ABC):
    """Port for CareRequests, AffectionTouch, and chronological TimelineEvents."""

    @abstractmethod
    async def save_care_request(self, request: CareRequest) -> CareRequest: ...

    @abstractmethod
    async def get_care_request(self, request_id: str) -> Optional[CareRequest]: ...

    @abstractmethod
    async def update_care_request_status(
        self, request_id: str, status: CareRequestStatus
    ) -> Optional[CareRequest]: ...

    @abstractmethod
    async def list_care_requests(self, carrier_id: str, limit: int = 20) -> list[CareRequest]: ...

    @abstractmethod
    async def save_affection_touch(self, touch: AffectionTouch) -> AffectionTouch: ...

    @abstractmethod
    async def save_timeline_event(self, event: TimelineEvent) -> TimelineEvent: ...

    @abstractmethod
    async def list_timeline_events(self, carrier_id: str, limit: int = 30) -> list[TimelineEvent]: ...
