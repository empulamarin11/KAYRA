from __future__ import annotations

import uuid

from app.application.ports.realtime import RealtimePublisherPort
from app.application.ports.repositories import (
    CommunicationRepositoryPort,
    GamificationRepositoryPort,
    IdentityRepositoryPort,
)
from app.domain.communication.entities import TimelineEvent
from app.domain.wellness.gamification.services import GamificationDomainService


class GamificationUseCases:
    def __init__(
        self,
        gamification_repo: GamificationRepositoryPort,
        identity_repo: IdentityRepositoryPort,
        comm_repo: CommunicationRepositoryPort,
        realtime: RealtimePublisherPort,
    ) -> None:
        self.gamification_repo = gamification_repo
        self.identity_repo = identity_repo
        self.comm_repo = comm_repo
        self.realtime = realtime

    async def get_profile(self, carrier_id: str) -> dict:
        profile = await self.gamification_repo.get_profile(carrier_id)
        if not profile:
            raise ValueError(f"Gamification profile for {carrier_id} not found.")
        return self._serialize(profile)

    async def complete_breathing_session(self, carrier_id: str) -> dict:
        profile = await self.gamification_repo.get_profile(carrier_id)
        if not profile:
            raise ValueError(f"Gamification profile for {carrier_id} not found.")

        profile, chest_just_unlocked = GamificationDomainService.award_points(
            profile,
            GamificationDomainService.BREATHING_REWARD_PTS,
            unlock_badge_id="breath_master",
            from_breathing=True,
        )
        await self.gamification_repo.save_profile(profile)

        await self.comm_repo.save_timeline_event(
            TimelineEvent(
                event_id=f"EVT-{uuid.uuid4().hex[:8].upper()}",
                carrier_id=carrier_id,
                category="gamification",
                title="Respiración guiada completada (+40 pts)",
                detail="Insignia 'Maestro del Respiro' iluminada.",
                severity="positive",
            )
        )

        carrier = await self.identity_repo.get_carrier(carrier_id)
        caregiver_id = carrier.paired_caregiver_id.value if carrier and carrier.paired_caregiver_id else None
        payload = self._serialize(profile)
        payload["points_awarded"] = GamificationDomainService.BREATHING_REWARD_PTS
        payload["chest_just_unlocked"] = chest_just_unlocked

        await self.realtime.broadcast_to_pair(
            carrier_id=carrier_id,
            caregiver_id=caregiver_id,
            event_type="gamification_update",
            payload=payload,
        )
        return payload

    async def open_weekly_chest(self, carrier_id: str) -> dict:
        profile = await self.gamification_repo.get_profile(carrier_id)
        if not profile:
            raise ValueError(f"Gamification profile for {carrier_id} not found.")
        profile = GamificationDomainService.open_weekly_chest(profile)
        await self.gamification_repo.save_profile(profile)
        return self._serialize(profile)

    @staticmethod
    def _serialize(profile) -> dict:
        return {
            "carrier_id": profile.carrier_id,
            "calm_points": profile.points.total,
            "weekly_goal": profile.points.weekly_goal,
            "streak_days": profile.streak_days,
            "breathing_sessions_completed": profile.breathing_sessions_completed,
            "chest": {
                "goal_points": profile.chest.goal_points,
                "unlocked": profile.chest.unlocked,
                "opened": profile.chest.opened,
                "reward_title": profile.chest.reward_title,
                "reward_message": profile.chest.reward_message,
            },
            "badges": [
                {
                    "badge_id": b.badge_id,
                    "title": b.title,
                    "description": b.description,
                    "emoji": b.emoji,
                    "unlocked": b.unlocked,
                }
                for b in profile.badges
            ],
        }
