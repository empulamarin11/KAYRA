from __future__ import annotations

from datetime import datetime, timezone

from app.domain.wellness.gamification.entities import GamificationProfile


class GamificationDomainService:
    """Positive-only gamification rules: CalmPoints, breathing sessions, badges, and WeeklyChest."""

    CHECKIN_REWARD_PTS = 20
    BREATHING_REWARD_PTS = 40
    ONBOARDING_WELCOME_PTS = 100

    @classmethod
    def award_points(
        cls,
        profile: GamificationProfile,
        points_delta: int,
        *,
        unlock_badge_id: str | None = None,
        from_breathing: bool = False,
    ) -> tuple[GamificationProfile, bool]:
        """Returns (updated_profile, chest_just_unlocked)."""
        was_unlocked = profile.chest.unlocked
        profile.points.add(points_delta)
        if from_breathing:
            profile.breathing_sessions_completed += 1

        now = datetime.now(timezone.utc)
        if unlock_badge_id:
            for badge in profile.badges:
                if badge.badge_id == unlock_badge_id and not badge.unlocked:
                    badge.unlocked = True
                    badge.unlocked_at = now

        if profile.points.total >= profile.chest.goal_points and not profile.chest.unlocked:
            profile.chest.unlocked = True
            profile.chest.unlocked_at = now

        profile.updated_at = now
        return profile, (not was_unlocked and profile.chest.unlocked)

    @staticmethod
    def open_weekly_chest(profile: GamificationProfile) -> GamificationProfile:
        if not profile.chest.unlocked:
            raise ValueError("El Cofre Semanal requiere 300 Puntos de Calma para abrirse.")
        profile.chest.opened = True
        profile.updated_at = datetime.now(timezone.utc)
        return profile
