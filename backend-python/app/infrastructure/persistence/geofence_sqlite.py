"""Adaptador SQLite para configurar geocercas.

Usa la misma tabla ``rikuy_geocercas`` que lee ``/rikuy``: lo que se configura aquí es
lo que Rikuy evalúa con cada telemetría, sin una segunda copia de los datos.
"""
from __future__ import annotations

from typing import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.geofence_use_cases import RepositorioConfiguracionGeocercasPort
from app.domain.safety.geocercas import Geocerca
from app.infrastructure.persistence.models import CarrierModel
from app.infrastructure.persistence.safety_experience_models import GeocercaRikuyModel
from app.infrastructure.persistence.safety_experience_sqlite import SqliteGeocercasRikuy


class SqliteConfiguracionGeocercas(RepositorioConfiguracionGeocercasPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion
        self.rikuy = SqliteGeocercasRikuy(sesion)

    async def existe_portadora(self, portadora_id: str) -> bool:
        return await self.sesion.get(CarrierModel, portadora_id) is not None

    async def listar(self, portadora_id: str) -> list[Geocerca]:
        return await self.rikuy.listar(portadora_id)

    async def fue_configurada(self, portadora_id: str) -> bool:
        consulta = select(GeocercaRikuyModel.geocerca_id).where(GeocercaRikuyModel.portadora_id == portadora_id).limit(1)
        return await self.sesion.scalar(consulta) is not None

    async def reemplazar(self, portadora_id: str, geocercas: Sequence[Geocerca]) -> None:
        filas = await self.sesion.scalars(
            select(GeocercaRikuyModel).where(GeocercaRikuyModel.portadora_id == portadora_id, GeocercaRikuyModel.activa)
        )
        vigentes = {fila.geocerca_id: fila for fila in filas}
        for geocerca in geocercas:
            fila = vigentes.pop(geocerca.identificador, None)
            if fila is None:
                await self.rikuy.agregar(portadora_id, geocerca)
                continue
            fila.nombre = geocerca.nombre
            fila.latitud = geocerca.centro.latitud
            fila.longitud = geocerca.centro.longitud
            fila.radio_metros = geocerca.radio_metros
            fila.nivel_riesgo = geocerca.nivel_riesgo.value
        for retirada in vigentes.values():
            retirada.activa = False
        await self.sesion.commit()
