"""Adaptador SQLite de la experiencia Kawsay. Lee las tablas existentes sin modificarlas."""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.wellness_experience_use_cases import RepositorioExperienciaPort
from app.domain.wellness.experiencia import ActividadKawsay
from app.infrastructure.persistence.models import (
    EmotionalCheckInModel,
    GamificationProfileModel,
    TimelineEventModel,
)
from app.infrastructure.persistence.wellness_experience_models import CuponUsadoModel


def _en_utc(momento: datetime) -> datetime:
    return momento if momento.tzinfo else momento.replace(tzinfo=timezone.utc)


class SqliteExperienciaKawsay(RepositorioExperienciaPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion

    async def obtener_actividad(self, portadora_id: str) -> ActividadKawsay | None:
        perfil = await self.sesion.get(GamificationProfileModel, portadora_id)
        if perfil is None:
            return None
        ultimo_check_in = await self.sesion.scalar(
            select(func.max(EmotionalCheckInModel.created_at)).where(EmotionalCheckInModel.carrier_id == portadora_id)
        )
        # /gamification solo guarda la fecha de cada respiración en la línea de tiempo.
        ultima_respiracion = await self.sesion.scalar(
            select(func.max(TimelineEventModel.created_at)).where(
                TimelineEventModel.carrier_id == portadora_id,
                TimelineEventModel.category == "gamification",
                TimelineEventModel.title.startswith("Respiración guiada"),
            )
        )
        return ActividadKawsay(
            portadora_id=portadora_id,
            puntos_calma=perfil.calm_points,
            meta_semanal=perfil.weekly_goal,
            racha=perfil.streak_days,
            cofre_abierto=perfil.chest_opened,
            ultimo_check_in=ultimo_check_in,
            ultima_respiracion=ultima_respiracion,
        )

    async def cupones_usados(self, portadora_id: str) -> dict[str, datetime]:
        filas = await self.sesion.scalars(select(CuponUsadoModel).where(CuponUsadoModel.portadora_id == portadora_id))
        return {f.cupon_id: _en_utc(f.usado_en) for f in filas}

    async def marcar_cupon_usado(self, portadora_id: str, cupon_id: str, usado_en: datetime) -> datetime:
        # Un doble toque no falla ni cambia la fecha del primer uso.
        await self.sesion.execute(
            insert(CuponUsadoModel)
            .values(portadora_id=portadora_id, cupon_id=cupon_id, usado_en=usado_en)
            .on_conflict_do_nothing()
        )
        await self.sesion.commit()
        return (await self.cupones_usados(portadora_id))[cupon_id]
