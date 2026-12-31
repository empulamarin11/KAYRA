from __future__ import annotations

from typing import Optional
from pydantic import BaseModel, Field

from app.domain.communication.entities import CareRequestStatus, CareRequestType
from app.domain.identity.entities import UserRole
from app.domain.wellness.entities import EmotionState


class DemoLoginRequest(BaseModel):
    unique_id: str = Field(..., examples=["RKY-7429", "FAM-3018"])


class RegisterRequest(BaseModel):
    full_name: str
    role: UserRole
    phone_number: str = "+593990000000"
    age: int = 19
    relationship: str = "Madre"
    device_mac: str = "C3:9A:4B:00:00:01"
    pair_with_id: Optional[str] = None
    # LOPDP: cada permiso se otorga de forma expresa; si no llega, queda desactivado.
    share_realtime_location: bool = False
    share_biometrics_and_kawsay: bool = False


class LopdpConsentUpdateRequest(BaseModel):
    share_realtime_location: Optional[bool] = None
    share_biometrics_and_kawsay: Optional[bool] = None
    emergency_ecu911_escalation: Optional[bool] = None
    sms_fallback_enabled: Optional[bool] = None


class LinkIdsRequest(BaseModel):
    carrier_id: str
    caregiver_id: str


class TelemetryIngestRequest(BaseModel):
    carrier_id: str = "RKY-7429"
    heart_rate_bpm: int = 78
    spo2_percent: float = 98.0
    accel_magnitude_g: float = 1.02
    fall_detected: bool = False
    panic_button_pressed: bool = False
    battery_percent: int = 92
    latitude: float = -0.1807
    longitude: float = -78.4678
    location_label: str = "Parque La Carolina · Zona Segura"
    steps_delta: int = 12


class EmotionalCheckInRequest(BaseModel):
    carrier_id: str = "RKY-7429"
    emotion: EmotionState
    note: str = ""


class CareRequestCreate(BaseModel):
    carrier_id: str = "RKY-7429"
    request_type: CareRequestType
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_label: Optional[str] = None
    note: Optional[str] = None

class CareRequestStatusUpdate(BaseModel):
    status: CareRequestStatus


class AffectionTouchCreate(BaseModel):
    from_caregiver_id: str = "FAM-3018"
    to_carrier_id: str = "RKY-7429"
    message: str = "Toque de cariño 💚 Estoy contigo"

class UserRegisterV2Request(BaseModel):
    first_name: str = Field(..., min_length=2, max_length=80)
    last_name: str = Field(..., min_length=2, max_length=80)
    username: str = Field(..., min_length=3, max_length=40)
    national_id: str = Field(..., min_length=6, max_length=20)
    phone_number: str = Field(..., min_length=7, max_length=32)
    password: str = Field(..., min_length=8, max_length=128)
    consent_lopdp: bool
    consent_version: str = "v1"


class UserLoginV2Request(BaseModel):
    username: str = Field(..., min_length=3, max_length=40)
    password: str = Field(..., min_length=1, max_length=128)