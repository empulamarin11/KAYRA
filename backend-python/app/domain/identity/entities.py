from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
import re
from typing import Optional


class UserRole(str, Enum):
    CARRIER = "carrier"
    CAREGIVER = "caregiver"


@dataclass(frozen=True)
class UniqueId:
    """Value Object for KAYRA ubiquitous identifiers: RKY-XXXX or FAM-XXXX."""

    value: str

    def __post_init__(self) -> None:
        if not re.match(r"^(RKY|FAM)-\d{4}$", self.value):
            raise ValueError(f"Invalid UniqueId format: {self.value}. Expected RKY-XXXX or FAM-XXXX.")

    @property
    def is_carrier(self) -> bool:
        return self.value.startswith("RKY-")

    @property
    def is_caregiver(self) -> bool:
        return self.value.startswith("FAM-")


@dataclass
class LopdpConsent:
    """
    Revocable active consent under Ecuador's Ley Orgánica de Protección de Datos Personales (LOPDP).
    """

    consent_id: str
    subject_id: str
    share_realtime_location: bool = True
    share_biometrics_and_kawsay: bool = True
    emergency_ecu911_escalation: bool = True
    sms_fallback_enabled: bool = True
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    revoked_at: Optional[datetime] = None

    def update_preferences(
        self,
        *,
        share_realtime_location: Optional[bool] = None,
        share_biometrics_and_kawsay: Optional[bool] = None,
        emergency_ecu911_escalation: Optional[bool] = None,
        sms_fallback_enabled: Optional[bool] = None,
    ) -> None:
        if share_realtime_location is not None:
            self.share_realtime_location = share_realtime_location
        if share_biometrics_and_kawsay is not None:
            self.share_biometrics_and_kawsay = share_biometrics_and_kawsay
        if emergency_ecu911_escalation is not None:
            self.emergency_ecu911_escalation = emergency_ecu911_escalation
        if sms_fallback_enabled is not None:
            self.sms_fallback_enabled = sms_fallback_enabled

        now = datetime.now(timezone.utc)
        self.updated_at = now
        if not self.share_realtime_location and not self.share_biometrics_and_kawsay:
            self.revoked_at = now
        else:
            self.revoked_at = None

    @property
    def is_active(self) -> bool:
        return self.revoked_at is None and (
            self.share_realtime_location or self.share_biometrics_and_kawsay
        )


@dataclass
class Carrier:
    """Wristband wearer entity (e.g., Camila · RKY-7429)."""

    unique_id: UniqueId
    full_name: str
    age: int
    device_mac: str
    phone_number: str
    paired_caregiver_id: Optional[UniqueId] = None
    consent: Optional[LopdpConsent] = None
    avatar_initials: str = "C"
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    @property
    def role(self) -> UserRole:
        return UserRole.CARRIER


@dataclass
class Caregiver:
    """Trusted family member / caregiver entity (e.g., Mamá Elena · FAM-3018)."""

    unique_id: UniqueId
    full_name: str
    relationship: str
    phone_number: str
    paired_carrier_ids: list[UniqueId] = field(default_factory=list)
    avatar_initials: str = "ME"
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    @property
    def role(self) -> UserRole:
        return UserRole.CAREGIVER
