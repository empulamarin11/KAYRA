from __future__ import annotations

from typing import AsyncIterator
from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.communication_use_cases import CommunicationUseCases
from app.application.use_cases.gamification_use_cases import GamificationUseCases
from app.application.use_cases.identity_use_cases import IdentityUseCases
from app.application.use_cases.safety_use_cases import SafetyUseCases
from app.application.use_cases.wellness_use_cases import WellnessUseCases
from app.infrastructure.persistence.database import AsyncSessionLocal
from app.infrastructure.persistence.sqlite_repositories import (
    SqliteCommunicationRepository,
    SqliteGamificationRepository,
    SqliteIdentityRepository,
    SqliteSafetyRepository,
    SqliteWellnessRepository,
)
from app.infrastructure.realtime.ws_manager import ws_manager


async def get_db_session() -> AsyncIterator[AsyncSession]:
    async with AsyncSessionLocal() as session:
        yield session


def get_identity_uc(session: AsyncSession = Depends(get_db_session)) -> IdentityUseCases:
    return IdentityUseCases(
        identity_repo=SqliteIdentityRepository(session),
        gamification_repo=SqliteGamificationRepository(session),
        safety_repo=SqliteSafetyRepository(session),
        wellness_repo=SqliteWellnessRepository(session),
    )


def get_safety_uc(session: AsyncSession = Depends(get_db_session)) -> SafetyUseCases:
    return SafetyUseCases(
        safety_repo=SqliteSafetyRepository(session),
        identity_repo=SqliteIdentityRepository(session),
        comm_repo=SqliteCommunicationRepository(session),
        realtime=ws_manager,
    )


def get_wellness_uc(session: AsyncSession = Depends(get_db_session)) -> WellnessUseCases:
    return WellnessUseCases(
        wellness_repo=SqliteWellnessRepository(session),
        gamification_repo=SqliteGamificationRepository(session),
        identity_repo=SqliteIdentityRepository(session),
        comm_repo=SqliteCommunicationRepository(session),
        realtime=ws_manager,
    )


def get_gamification_uc(session: AsyncSession = Depends(get_db_session)) -> GamificationUseCases:
    return GamificationUseCases(
        gamification_repo=SqliteGamificationRepository(session),
        identity_repo=SqliteIdentityRepository(session),
        comm_repo=SqliteCommunicationRepository(session),
        realtime=ws_manager,
    )


def get_communication_uc(session: AsyncSession = Depends(get_db_session)) -> CommunicationUseCases:
    return CommunicationUseCases(
        comm_repo=SqliteCommunicationRepository(session),
        identity_repo=SqliteIdentityRepository(session),
        safety_repo=SqliteSafetyRepository(session),
        wellness_repo=SqliteWellnessRepository(session),
        gamification_repo=SqliteGamificationRepository(session),
        realtime=ws_manager,
    )
