from __future__ import annotations

import pytest
from httpx import ASGITransport, AsyncClient

from app.infrastructure.persistence.database import engine, init_db
from app.infrastructure.persistence.seed import seed_initial_data
from app.main import app


@pytest.mark.asyncio
async def test_seed_and_full_kayra_flow():
    await init_db()
    await seed_initial_data()

    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            health = await client.get("/health")
            assert health.status_code == 200
            assert health.json()["status"] == "ok"

            camila = await client.post("/auth/demo-login", json={"unique_id": "RKY-7429"})
            assert camila.status_code == 200
            assert camila.json()["full_name"] == "Camila"
            assert camila.json()["paired_id"] == "FAM-3018"

            elena = await client.post("/auth/demo-login", json={"unique_id": "FAM-3018"})
            assert elena.status_code == 200
            assert elena.json()["full_name"] == "Mamá Elena"

            snap = await client.get("/sync/snapshot/RKY-7429")
            assert snap.status_code == 200
            data = snap.json()
            assert data["gamification"]["calm_points"] >= 260
            assert data["kawsay"]["cosine_similarity"] > 0.9

            chk = await client.post(
                "/wellness/checkin",
                json={"carrier_id": "RKY-7429", "emotion": "Tranquila", "note": "Todo bien"},
            )
            assert chk.status_code == 200
            assert chk.json()["points_awarded"] == 20

            breath = await client.post("/gamification/RKY-7429/breathing-complete")
            assert breath.status_code == 200
            assert breath.json()["calm_points"] >= 300
            assert breath.json()["chest"]["unlocked"] is True

            dev = await client.post("/wellness/simulate-48h-deviation/RKY-7429")
            assert dev.status_code == 200
            assert dev.json()["deviation"]["status"] == "significant_deviation"
            assert dev.json()["deviation"]["suggested_channel"] == "linea_171_op6"

            tel = await client.post(
                "/telemetry/ingest",
                json={
                    "carrier_id": "RKY-7429",
                    "heart_rate_bpm": 116,
                    "spo2_percent": 97.5,
                    "accel_magnitude_g": 3.2,
                    "fall_detected": True,
                    "panic_button_pressed": False,
                    "battery_percent": 90,
                    "latitude": -0.1888,
                    "longitude": -78.4925,
                    "location_label": "Av. Occidental",
                },
            )
            assert tel.status_code == 200
            alert_types = {a["alert_type"] for a in tel.json()["alerts"]}
            assert "fall_detected" in alert_types
            assert "danger_zone" in alert_types

            wd_lost = await client.post("/telemetry/watchdog/RKY-7429/simulate-lost")
            assert wd_lost.status_code == 200
            assert wd_lost.json()["status"] == "signal_lost"
            assert wd_lost.json()["sms_fallback_sent"] is True

            wd_ok = await client.post("/telemetry/watchdog/RKY-7429/restore")
            assert wd_ok.status_code == 200
            assert wd_ok.json()["status"] == "online"

            req = await client.post(
                "/sync/care-requests",
                json={"carrier_id": "RKY-7429", "request_type": "need_to_talk"},
            )
            assert req.status_code == 200
            assert req.json()["title"] == "Mamá, necesito hablar"

            touch = await client.post(
                "/sync/affection-touch",
                json={"from_caregiver_id": "FAM-3018", "to_carrier_id": "RKY-7429"},
            )
            assert touch.status_code == 200
            assert touch.json()["vibration_pattern"] == "gentle_double_pulse"
    finally:
        await engine.dispose()
