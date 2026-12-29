"""Tabla y adaptadores SQLite de identidad para la pantalla A4.

La tabla ``identity_preferences`` se registra en el ``Base`` del proyecto; ``init_db`` la crea.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import DateTime, String
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Mapped, mapped_column

from app.application.use_cases.identity_preferences_use_cases import (
    RepositorioCirculoPort,
    RepositorioPreferenciasPort,
)
from app.domain.identity.preferencias import PreferenciaVisual
from app.infrastructure.persistence.database import Base
from app.infrastructure.persistence.models import CaregiverModel, CarrierModel


class IdentityPreferenceModel(Base):
    __tablename__ = "identity_preferences"

    unique_id: Mapped[str] = mapped_column(String(16), primary_key=True)
    theme: Mapped[str] = mapped_column(String(32))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class SqlitePreferenciasVisuales(RepositorioPreferenciasPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion

    async def existe_identidad(self, identificador: str) -> bool:
        modelo = CarrierModel if identificador.startswith("RKY-") else CaregiverModel
        return await self.sesion.get(modelo, identificador) is not None

    async def obtener_tema(self, identificador: str) -> Optional[str]:
        fila = await self.sesion.get(IdentityPreferenceModel, identificador)
        return fila.theme if fila else None

    async def guardar_tema(self, preferencia: PreferenciaVisual) -> None:
        fila = await self.sesion.get(IdentityPreferenceModel, preferencia.identificador)
        if fila is None:
            fila = IdentityPreferenceModel(unique_id=preferencia.identificador, theme=preferencia.tema)
            self.sesion.add(fila)
        fila.theme = preferencia.tema
        fila.updated_at = datetime.now(timezone.utc)
        await self.sesion.commit()


class SqliteCirculoFamiliar(RepositorioCirculoPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion

    async def obtener_portadora(self, identificador: str) -> Optional[dict]:
        fila = await self.sesion.get(CarrierModel, identificador)
        if fila is None:
            return None
        return {
            "identificador": fila.unique_id,
            "nombre": fila.full_name,
            "vinculada_con": fila.paired_caregiver_id,
        }

    async def obtener_cuidadora(self, identificador: str) -> Optional[dict]:
        fila = await self.sesion.get(CaregiverModel, identificador)
        if fila is None:
            return None
        try:
            portadoras = json.loads(fila.paired_carrier_ids_json or "[]")
        except ValueError:
            portadoras = []
        return {
            "identificador": fila.unique_id,
            "nombre": fila.full_name,
            "relacion": fila.relationship,
            "portadoras": portadoras,
        }
