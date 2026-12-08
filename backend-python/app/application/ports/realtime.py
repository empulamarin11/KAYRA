from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class RealtimePublisherPort(ABC):
    """Port for pushing synchronized realtime events between RKY-XXXX and FAM-XXXX."""

    @abstractmethod
    async def broadcast_to_pair(
        self,
        *,
        carrier_id: str,
        caregiver_id: str | None,
        event_type: str,
        payload: dict[str, Any],
    ) -> None: ...
