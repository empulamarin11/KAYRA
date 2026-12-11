from __future__ import annotations

import uuid

from app.application.ports.realtime import RealtimePublisherPort
from app.application.ports.repositories import (
    CommunicationRepositoryPort,
    GamificationRepositoryPort,
    IdentityRepositoryPort,
    WellnessRepositoryPort,
)
from app.domain.communication.entities import TimelineEvent
from app.domain.wellness.gamification.services import GamificationDomainService
from app.domain.wellness.entities import EmotionState, EmotionalCheckIn
from app.domain.wellness.services import WellnessDomainService


class WellnessUseCases:
    def __init__(
        self,
        wellness_repo: WellnessRepositoryPort,
        gamification_repo: GamificationRepositoryPort,
        identity_repo: IdentityRepositoryPort,
        comm_repo: CommunicationRepositoryPort,
        realtime: RealtimePublisherPort,
    ) -> None:
        self.wellness_repo = wellness_repo
        self.gamification_repo = gamification_repo
        self.identity_repo = identity_repo
        self.comm_repo = comm_repo
        self.realtime = realtime

    async def get_baseline_and_deviation(
        self,
        carrier_id: str,
        *,
        sleep_hours: float | None = None,
        resting_hr_bpm: float | None = None,
        mobility_score: float | None = None,
    ) -> dict:
        samples = await self.wellness_repo.get_baseline_samples(carrier_id)
        baseline = WellnessDomainService.build_baseline(carrier_id, samples)
        latest = samples[-1]
        cur_sleep = sleep_hours if sleep_hours is not None else latest.sleep_hours
        cur_hr = resting_hr_bpm if resting_hr_bpm is not None else latest.resting_hr_bpm
        cur_mob = mobility_score if mobility_score is not None else latest.mobility_score

        report = WellnessDomainService.evaluate_deviation(
            baseline,
            sleep_hours=cur_sleep,
            resting_hr_bpm=cur_hr,
            mobility_score=cur_mob,
        )
        latest_checkin = await self.wellness_repo.get_latest_checkin(carrier_id)

        return {
            "carrier_id": carrier_id,
            "baseline": {
                "sleep_mean_hours": round(baseline.sleep_mean, 1),
                "hr_mean_bpm": round(baseline.hr_mean, 1),
                "mobility_mean": round(baseline.mobility_mean, 1),
                "samples_count": len(baseline.samples),
            },
            "deviation": {
                "cosine_similarity": report.cosine_similarity,
                "z_score_sleep": report.z_score_sleep,
                "z_score_hr": report.z_score_hr,
                "z_score_mobility": report.z_score_mobility,
                "composite_deviation_score": report.composite_deviation_score,
                "status": report.status,
                "headline": report.headline,
                "recommendation": report.recommendation,
                "suggested_channel": report.suggested_channel.value,
                "latest_sleep_hours": report.latest_sleep_hours,
                "latest_resting_hr": report.latest_resting_hr,
                "latest_mobility_score": report.latest_mobility_score,
            },
            "latest_emotion": latest_checkin.emotion.value if latest_checkin else EmotionState.CALM.value,
        }

    async def simulate_48h_deviation(self, carrier_id: str) -> dict:
        """Simulates 48h insomnia + isolation anomaly via NumPy Z-score & cosine similarity."""
        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver_id = carrier.paired_caregiver_id.value if carrier and carrier.paired_caregiver_id else None

        result = await self.get_baseline_and_deviation(
            carrier_id,
            sleep_hours=3.8,
            resting_hr_bpm=92.0,
            mobility_score=22.0,
        )
        await self.comm_repo.save_timeline_event(
            TimelineEvent(
                event_id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
                carrier_id=carrier_id,
                category="wellness",
                title=result["deviation"]["headline"],
                detail=result["deviation"]["recommendation"],
                severity="warning",
            )
        )
        await self.realtime.broadcast_to_pair(
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            event_type="kawsay_deviation_alert",
            payload=result,
        )
        return result

    async def record_emotional_checkin(
        self, carrier_id: str, emotion: EmotionState, note: str = ""
    ) -> dict:
        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver_id = carrier.paired_caregiver_id.value if carrier and carrier.paired_caregiver_id else None

        checkin = EmotionalCheckIn(
            checkin_id=f"CHK-{uuid.uuid4().hex[:8].upper()}",
            carrier_id=carrier_id,
            emotion=emotion,
            points_awarded=GamificationDomainService.CHECKIN_REWARD_PTS,
            note=note,
        )
        await self.wellness_repo.save_checkin(checkin)

        profile = await self.gamification_repo.get_profile(carrier_id)
        chest_just_unlocked = False
        total_points = 0
        if profile:
            profile, chest_just_unlocked = GamificationDomainService.award_points(
                profile, GamificationDomainService.CHECKIN_REWARD_PTS
            )
            await self.gamification_repo.save_profile(profile)
            total_points = profile.points.total

        await self.comm_repo.save_timeline_event(
            TimelineEvent(
                event_id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
                carrier_id=carrier_id,
                category="wellness",
                title=f"Check-in emocional: {emotion.value}",
                detail=f"{carrier.full_name if carrier else carrier_id} compartió su estado (+20 pts).",
                severity="warning" if emotion == EmotionState.NEED_TO_TALK else "positive",
            )
        )

        payload = {
            "checkin_id": checkin.checkin_id,
            "carrier_id": carrier_id,
            "emotion": emotion.value,
            "points_awarded": checkin.points_awarded,
            "total_points": total_points,
            "chest_just_unlocked": chest_just_unlocked,
            "created_at": checkin.created_at.isoformat(),
        }

        await self.realtime.broadcast_to_pair(
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            event_type="emotion_checkin",
            payload=payload,
        )
        return payload
