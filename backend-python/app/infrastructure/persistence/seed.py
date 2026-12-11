from __future__ import annotations

from datetime import datetime, timedelta, timezone

from app.domain.communication.entities import TimelineEvent
from app.domain.wellness.gamification.entities import (
    BadgeMedal,
    CalmPoints,
    GamificationProfile,
    WeeklyChest,
)
from app.domain.identity.entities import Caregiver, Carrier, LopdpConsent, UniqueId
from app.domain.safety.entities import (
    GeoCoordinate,
    GeofenceRiskLevel,
    GeofenceZone,
    HeartbeatWatchdog,
    TelemetryReading,
    WatchdogStatus,
)
from app.domain.wellness.entities import DailyWellnessSample, EmotionState, EmotionalCheckIn
from app.infrastructure.persistence.database import AsyncSessionLocal
from app.infrastructure.persistence.sqlite_repositories import (
    SqliteCommunicationRepository,
    SqliteGamificationRepository,
    SqliteIdentityRepository,
    SqliteSafetyRepository,
    SqliteWellnessRepository,
)


async def seed_initial_data() -> None:
    """Seeds Camila (RKY-7429) and Mamá Elena (FAM-3018) with realistic initial state."""
    async with AsyncSessionLocal() as session:
        id_repo = SqliteIdentityRepository(session)
        existing_camila = await id_repo.get_carrier("RKY-7429")
        if existing_camila:
            return

        safety_repo = SqliteSafetyRepository(session)
        wellness_repo = SqliteWellnessRepository(session)
        gamification_repo = SqliteGamificationRepository(session)
        comm_repo = SqliteCommunicationRepository(session)

        now = datetime.now(timezone.utc)

        consent = LopdpConsent(
            consent_id="LOPDP-CAMILA-01",
            subject_id="RKY-7429",
            share_realtime_location=True,
            share_biometrics_and_kawsay=True,
            emergency_ecu911_escalation=True,
            sms_fallback_enabled=True,
        )
        await id_repo.save_consent(consent)

        camila = Carrier(
            unique_id=UniqueId("RKY-7429"),
            full_name="Camila",
            age=19,
            device_mac="C3:9A:4B:74:29:01",
            phone_number="+593991237429",
            paired_caregiver_id=UniqueId("FAM-3018"),
            consent=consent,
            avatar_initials="C",
        )
        await id_repo.save_carrier(camila)

        elena = Caregiver(
            unique_id=UniqueId("FAM-3018"),
            full_name="Mamá Elena",
            relationship="Madre",
            phone_number="+593998883018",
            paired_carrier_ids=[UniqueId("RKY-7429")],
            avatar_initials="ME",
        )
        await id_repo.save_caregiver(elena)

        # Geofences (Quito demo zones)
        zones = [
            GeofenceZone(
                zone_id="ZONE-SAFE-CAMPUS",
                name="Campus Universitario & Parque La Carolina",
                center=GeoCoordinate(-0.1807, -78.4678, "Parque La Carolina, Quito"),
                radius_meters=650,
                risk_level=GeofenceRiskLevel.SAFE,
            ),
            GeofenceZone(
                zone_id="ZONE-SAFE-HOME",
                name="Casa Familiar · Sector Norte",
                center=GeoCoordinate(-0.1725, -78.4810, "Casa Familiar"),
                radius_meters=400,
                risk_level=GeofenceRiskLevel.SAFE,
            ),
            GeofenceZone(
                zone_id="ZONE-DANGER-01",
                name="Corredor Av. Occidental · Baja Iluminación",
                center=GeoCoordinate(-0.1888, -78.4925, "Av. Occidental"),
                radius_meters=450,
                risk_level=GeofenceRiskLevel.DANGEROUS,
            ),
        ]
        await safety_repo.save_geofences(zones)

        home_loc = GeoCoordinate(-0.1807, -78.4678, "Parque La Carolina · Zona Segura")
        await safety_repo.save_telemetry(
            TelemetryReading(
                reading_id="TEL-SEED-001",
                carrier_id="RKY-7429",
                heart_rate_bpm=78,
                spo2_percent=98.2,
                accel_magnitude_g=1.01,
                fall_detected=False,
                panic_button_pressed=False,
                battery_percent=92,
                location=home_loc,
                steps_delta=42,
                recorded_at=now - timedelta(seconds=12),
            )
        )
        await safety_repo.save_watchdog(
            HeartbeatWatchdog(
                carrier_id="RKY-7429",
                last_heartbeat_at=now - timedelta(seconds=12),
                last_known_location=home_loc,
                battery_percent=92,
                timeout_seconds=60,
                status=WatchdogStatus.ONLINE,
            )
        )

        # 7-day KawsayBaseline (mean sleep ~7.4h, resting HR ~74 bpm, mobility ~78)
        samples = [
            DailyWellnessSample(1, 7.5, 73.0, 80.0, now - timedelta(days=6)),
            DailyWellnessSample(2, 7.2, 74.0, 76.0, now - timedelta(days=5)),
            DailyWellnessSample(3, 7.6, 72.0, 82.0, now - timedelta(days=4)),
            DailyWellnessSample(4, 7.1, 75.0, 75.0, now - timedelta(days=3)),
            DailyWellnessSample(5, 7.5, 74.0, 79.0, now - timedelta(days=2)),
            DailyWellnessSample(6, 7.4, 73.0, 77.0, now - timedelta(days=1)),
            DailyWellnessSample(7, 7.5, 74.0, 78.0, now),
        ]
        await wellness_repo.save_baseline_samples("RKY-7429", samples)
        await wellness_repo.save_checkin(
            EmotionalCheckIn(
                checkin_id="CHK-SEED-001",
                carrier_id="RKY-7429",
                emotion=EmotionState.CALM,
                points_awarded=20,
                note="Inicio de día en calma.",
                created_at=now - timedelta(minutes=25),
            )
        )

        # Gamification: 260 pts (so +40 breathing or 2 checkins unlocks the 300 pts WeeklyChest!)
        await gamification_repo.save_profile(
            GamificationProfile(
                carrier_id="RKY-7429",
                points=CalmPoints(total=260, weekly_goal=300),
                streak_days=6,
                chest=WeeklyChest(goal_points=300, unlocked=False, opened=False),
                badges=[
                    BadgeMedal(
                        badge_id="first_step",
                        title="Cuidado Constante",
                        description="6 días seguidos cuidando tu bienestar.",
                        emoji="🔥",
                        unlocked=True,
                    ),
                    BadgeMedal(
                        badge_id="breath_master",
                        title="Maestro del Respiro",
                        description="Completa una sesión guiada Inhala 4s · Exhala 6s.",
                        emoji="🌬️",
                        unlocked=False,
                    ),
                    BadgeMedal(
                        badge_id="family_bond",
                        title="Vínculo Activo",
                        description="Comparte tu estado diario con Mamá Elena.",
                        emoji="💚",
                        unlocked=True,
                    ),
                ],
                breathing_sessions_completed=2,
            )
        )

        await comm_repo.save_timeline_event(
            TimelineEvent(
                event_id="EVT-SEED-01",
                carrier_id="RKY-7429",
                category="safety",
                title="Pulsera RIKUY conectada",
                detail="Latido Watchdog 60s activo en Zona Segura (92% batería).",
                severity="positive",
                created_at=now - timedelta(minutes=30),
            )
        )
        await comm_repo.save_timeline_event(
            TimelineEvent(
                event_id="EVT-SEED-02",
                carrier_id="RKY-7429",
                category="wellness",
                title="Check-in emocional: Tranquila",
                detail="Camila registró su estado matutino (+20 Puntos de Calma).",
                severity="positive",
                created_at=now - timedelta(minutes=15),
            )
        )
