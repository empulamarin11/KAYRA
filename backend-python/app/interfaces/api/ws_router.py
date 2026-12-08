from __future__ import annotations

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.infrastructure.realtime.ws_manager import ws_manager

router = APIRouter(tags=["Realtime WebSocket"])


@router.websocket("/ws/{unique_id}")
async def websocket_endpoint(websocket: WebSocket, unique_id: str):
    await ws_manager.connect(unique_id, websocket)
    await websocket.send_json(
        {
            "type": "connected",
            "unique_id": unique_id,
            "message": f"Sincronización en tiempo real activa para {unique_id}",
        }
    )
    try:
        while True:
            data = await websocket.receive_json()
            # Keepalive / echo ping for ESP32-C3 and Expo clients
            if data.get("type") == "ping":
                await websocket.send_json({"type": "pong", "unique_id": unique_id})
    except WebSocketDisconnect:
        ws_manager.disconnect(unique_id, websocket)
