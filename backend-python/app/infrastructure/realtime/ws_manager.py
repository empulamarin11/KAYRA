from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any
from fastapi import WebSocket

from app.application.ports.realtime import RealtimePublisherPort


class ConnectionManager(RealtimePublisherPort):
    """WebSocket connection registry synchronized by UniqueId (RKY-XXXX / FAM-XXXX)."""

    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, unique_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections[unique_id].add(websocket)

    def disconnect(self, unique_id: str, websocket: WebSocket) -> None:
        if unique_id in self._connections:
            self._connections[unique_id].discard(websocket)
            if not self._connections[unique_id]:
                del self._connections[unique_id]

    async def send_to_id(self, unique_id: str, message: dict[str, Any]) -> None:
        sockets = list(self._connections.get(unique_id, set()))
        stale: list[WebSocket] = []
        for ws in sockets:
            try:
                await ws.send_json(message)
            except Exception:
                stale.append(ws)
        for ws in stale:
            self.disconnect(unique_id, ws)

    async def broadcast_to_pair(
        self,
        *,
        carrier_id: str,
        caregiver_id: str | None,
        event_type: str,
        payload: dict[str, Any],
    ) -> None:
        envelope = {
            "type": event_type,
            "carrier_id": carrier_id,
            "caregiver_id": caregiver_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "payload": payload,
        }
        await self.send_to_id(carrier_id, envelope)
        if caregiver_id:
            await self.send_to_id(caregiver_id, envelope)


ws_manager = ConnectionManager()
