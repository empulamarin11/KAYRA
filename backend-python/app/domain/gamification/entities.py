from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional


@dataclass
class CalmPoints:
    """Non-punitive positive reinforcement points."""

    total: int = 0
    weekly_goal: int = 300

    def add(self, amount: int) -> int:
        if amount < 0:
            raise ValueError("KAYRA gamification is strictly positive; negative points are forbidden.")
        self.total += amount
        return self.total


@dataclass
class WeeklyChest:
    """Unlocked automatically when CalmPoints reach 300 pts."""

    goal_points: int = 300
    unlocked: bool = False
    opened: bool = False
    reward_title: str = "Cofre Semanal de Bienestar"
    reward_message: str = "¡Meta alcanzada! Desbloqueaste una actividad especial en familia con Mamá Elena."
    unlocked_at: Optional[datetime] = None


@dataclass
class BadgeMedal:
    badge_id: str
    title: str
    description: str
    emoji: str
    unlocked: bool = False
    unlocked_at: Optional[datetime] = None


@dataclass
class GamificationProfile:
    carrier_id: str
    points: CalmPoints
    streak_days: int
    chest: WeeklyChest
    badges: list[BadgeMedal] = field(default_factory=list)
    breathing_sessions_completed: int = 0
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
