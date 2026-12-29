from __future__ import annotations

import uuid
from typing import Optional

from app.application.ports.repositories import (
    GamificationRepositoryPort,
    IdentityRepositoryPort,
    SafetyRepositoryPort,
    WellnessRepositoryPort,
)
from app.domain.wellness.gamification.entities import (
    BadgeMedal,
    CalmPoints,
    GamificationProfile,
    WeeklyChest,
)
from app.domain.identity.entities import Caregiver, Carrier, LopdpConsent, UniqueId, UserRole
from app.domain.identity.services import IdentityDomainService
from app.domain.safety.entities import GeoCoordinate, HeartbeatWatchdog, WatchdogStatus
from app.domain.wellness.entities import DailyWellnessSample


class IdentityUseCases:
    def __init__(
        self,
        identity_repo: IdentityRepositoryPort,
        gamification_repo: GamificationRepositoryPort,
        safety_repo: SafetyRepositoryPort,
        wellness_repo: WellnessRepositoryPort,
    ) -> None:
        self.identity_repo = identity_repo
        self.gamification_repo = gamification_repo
        self.safety_repo = safety_repo
        self.wellness_repo = wellness_repo

    async def demo_login(self, unique_id: str) -> dict:
        if unique_id.startswith("RKY-"):
            carrier = await self.identity_repo.get_carrier(unique_id)
            if not carrier:
                raise ValueError(f"Carrier {unique_id} not found.")
            consent = await self.identity_repo.get_consent(unique_id)
            caregiver = (
                await self.identity_repo.get_caregiver(carrier.paired_caregiver_id.value)
                if carrier.paired_caregiver_id
                else None
            )
            return {
                "role": UserRole.CARRIER.value,
                "unique_id": carrier.unique_id.value,
                "full_name": carrier.full_name,
                "paired_id": caregiver.unique_id.value if caregiver else None,
                "paired_name": caregiver.full_name if caregiver else None,
                "device_mac": carrier.device_mac,
                "consent": consent,
            }

        caregiver = await self.identity_repo.get_caregiver(unique_id)
        if not caregiver:
            raise ValueError(f"Caregiver {unique_id} not found.")
        primary_carrier_id = (
            caregiver.paired_carrier_ids[0].value if caregiver.paired_carrier_ids else None
        )
        carrier = (
            await self.identity_repo.get_carrier(primary_carrier_id)
            if primary_carrier_id
            else None
        )
        consent = (
            await self.identity_repo.get_consent(primary_carrier_id)
            if primary_carrier_id
            else None
        )
        return {
            "role": UserRole.CAREGIVER.value,
            "unique_id": caregiver.unique_id.value,
            "full_name": caregiver.full_name,
            "paired_id": carrier.unique_id.value if carrier else None,
            "paired_name": carrier.full_name if carrier else None,
            "device_mac": carrier.device_mac if carrier else None,
            "consent": consent,
        }

    async def register_user(
        self,
        *,
        full_name: str,
        role: UserRole,
        phone_number: str,
        age: int = 19,
        relationship: str = "Madre",
        device_mac: str = "AA:BB:CC:11:22:33",
        pair_with_id: Optional[str] = None,
        share_realtime_location: bool = False,
        share_biometrics_and_kawsay: bool = False,
    ) -> dict:
        existing_ids = await self.identity_repo.list_all_ids()
        new_id = IdentityDomainService.generate_unique_id(role, existing_ids)
        initials = "".join(part[0].upper() for part in full_name.split()[:2]) or "K"

        if role == UserRole.CARRIER:
            consent = LopdpConsent(
                consent_id=f"LOPDP-{uuid.uuid4().hex[:8].upper()}",
                subject_id=new_id.value,
                share_realtime_location=share_realtime_location,
                share_biometrics_and_kawsay=share_biometrics_and_kawsay,
            )
            await self.identity_repo.save_consent(consent)

            paired_caregiver: Optional[Caregiver] = None
            if pair_with_id:
                paired_caregiver = await self.identity_repo.get_caregiver(pair_with_id)
            if not paired_caregiver:
                paired_caregiver = await self.identity_repo.get_caregiver("FAM-3018")

            carrier = Carrier(
                unique_id=new_id,
                full_name=full_name,
                age=age,
                device_mac=device_mac,
                phone_number=phone_number,
                paired_caregiver_id=paired_caregiver.unique_id if paired_caregiver else None,
                consent=consent,
                avatar_initials=initials,
            )
            await self.identity_repo.save_carrier(carrier)
            if paired_caregiver:
                await self.identity_repo.link_carrier_caregiver(
                    carrier.unique_id.value, paired_caregiver.unique_id.value
                )

            # Initialize baseline, watchdog, and +100 CalmPoints welcome gift
            await self.safety_repo.save_watchdog(
                HeartbeatWatchdog(
                    carrier_id=new_id.value,
                    last_heartbeat_at=carrier.created_at,
                    last_known_location=GeoCoordinate(-0.1807, -78.4678, "Parque La Carolina, Quito"),
                    battery_percent=95,
                    status=WatchdogStatus.ONLINE,
                )
            )
            await self.wellness_repo.save_baseline_samples(
                new_id.value,
                [
                    DailyWellnessSample(day_index=i, sleep_hours=7.4, resting_hr_bpm=72.0, mobility_score=78.0)
                    for i in range(1, 8)
                ],
            )
            await self.gamification_repo.save_profile(
                GamificationProfile(
                    carrier_id=new_id.value,
                    points=CalmPoints(total=100, weekly_goal=300),
                    streak_days=1,
                    chest=WeeklyChest(goal_points=300, unlocked=False, opened=False),
                    badges=[
                        BadgeMedal("first_step", "Primer Paso KAWSAY", "Completaste tu registro con consentimiento LOPDP.", "✨", True),
                        BadgeMedal("breath_master", "Maestro del Respiro", "Completa una sesión guiada 4s/6s.", "🌬️", False),
                        BadgeMedal("week_streak", "Racha de 7 días", "Mantén tu cuidado diario por una semana.", "🔥", False),
                    ],
                )
            )

            return {
                "role": UserRole.CARRIER.value,
                "unique_id": carrier.unique_id.value,
                "full_name": carrier.full_name,
                "paired_id": paired_caregiver.unique_id.value if paired_caregiver else None,
                "paired_name": paired_caregiver.full_name if paired_caregiver else None,
                "welcome_points": 100,
                "consent": consent,
            }

        # Caregiver registration
        paired_carrier_ids: list[UniqueId] = []
        target_carrier = await self.identity_repo.get_carrier(pair_with_id or "RKY-7429")
        if target_carrier:
            paired_carrier_ids.append(target_carrier.unique_id)

        caregiver = Caregiver(
            unique_id=new_id,
            full_name=full_name,
            relationship=relationship,
            phone_number=phone_number,
            paired_carrier_ids=paired_carrier_ids,
            avatar_initials=initials,
        )
        await self.identity_repo.save_caregiver(caregiver)
        if target_carrier:
            await self.identity_repo.link_carrier_caregiver(
                target_carrier.unique_id.value, caregiver.unique_id.value
            )

        return {
            "role": UserRole.CAREGIVER.value,
            "unique_id": caregiver.unique_id.value,
            "full_name": caregiver.full_name,
            "paired_id": target_carrier.unique_id.value if target_carrier else None,
            "paired_name": target_carrier.full_name if target_carrier else None,
            "welcome_points": 100,
            "consent": None,
        }

    async def update_lopdp_consent(
        self,
        subject_id: str,
        *,
        share_realtime_location: Optional[bool] = None,
        share_biometrics_and_kawsay: Optional[bool] = None,
        emergency_ecu911_escalation: Optional[bool] = None,
        sms_fallback_enabled: Optional[bool] = None,
    ) -> LopdpConsent:
        consent = await self.identity_repo.get_consent(subject_id)
        if not consent:
            consent = LopdpConsent(
                consent_id=f"LOPDP-{uuid.uuid4().hex[:8].upper()}",
                subject_id=subject_id,
            )
        consent.update_preferences(
            share_realtime_location=share_realtime_location,
            share_biometrics_and_kawsay=share_biometrics_and_kawsay,
            emergency_ecu911_escalation=emergency_ecu911_escalation,
            sms_fallback_enabled=sms_fallback_enabled,
        )
        return await self.identity_repo.save_consent(consent)

    async def link_ids(self, carrier_id: str, caregiver_id: str) -> dict:
        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver = await self.identity_repo.get_caregiver(caregiver_id)
        if not carrier:
            raise ValueError(f"Portador {carrier_id} no encontrado.")
        if not caregiver:
            raise ValueError(f"Familiar {caregiver_id} no encontrado.")
        consent = await self.identity_repo.get_consent(carrier_id)
        if not consent or not consent.is_active:
            raise PermissionError("El consentimiento LOPDP debe estar activo para vincular dispositivos.")
        IdentityDomainService.pair_carrier_and_caregiver(carrier, caregiver, consent)
        await self.identity_repo.link_carrier_caregiver(carrier_id, caregiver_id)
        return {
            "carrier_id": carrier.unique_id.value,
            "carrier_name": carrier.full_name,
            "caregiver_id": caregiver.unique_id.value,
            "caregiver_name": caregiver.full_name,
            "linked": True,
        }
