from __future__ import annotations

import random

from app.domain.identity.entities import Caregiver, Carrier, LopdpConsent, UniqueId, UserRole


class IdentityDomainService:
    """Domain rules for generating KAYRA IDs, linking Carrier-Caregiver pairs, and enforcing LOPDP."""

    @staticmethod
    def generate_unique_id(role: UserRole, existing_ids: set[str] | None = None) -> UniqueId:
        prefix = "RKY" if role == UserRole.CARRIER else "FAM"
        taken = existing_ids or set()
        for _ in range(100):
            candidate = f"{prefix}-{random.randint(1000, 9999)}"
            if candidate not in taken:
                return UniqueId(candidate)
        raise RuntimeError("Unable to allocate unique KAYRA ID.")

    @staticmethod
    def pair_carrier_and_caregiver(
        carrier: Carrier,
        caregiver: Caregiver,
        consent: LopdpConsent,
    ) -> None:
        if not consent.is_active:
            raise PermissionError("LOPDP consent must be active to pair a Carrier and Caregiver.")
        carrier.paired_caregiver_id = caregiver.unique_id
        if carrier.unique_id not in caregiver.paired_carrier_ids:
            caregiver.paired_carrier_ids.append(carrier.unique_id)
