"""Configuración de geocercas por Portadora (prefijo ``/safety/geofences``).

El Integrante 1 lo registra en ``main.py`` con ``app.include_router(router)``.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.geofence_use_cases import (
    ConfigurarGeocercas,
    GeocercaAjena,
    PortadoraNoEncontrada,
)
from app.domain.safety.geocercas import Geocerca
from app.infrastructure.persistence.geofence_sqlite import SqliteConfiguracionGeocercas
from app.interfaces.api.dependencies import get_db_session
from app.interfaces.api.geofence_schemas import ConfiguracionGeocercasRequest
from app.interfaces.api.safety_experience_schemas import geocerca_a_json

router = APIRouter(prefix="/safety/geofences", tags=["Safety · Geocercas"])


def get_geofence_uc(sesion: AsyncSession = Depends(get_db_session)) -> ConfigurarGeocercas:
    return ConfigurarGeocercas(SqliteConfiguracionGeocercas(sesion))


def _configuracion_a_json(carrier_id: str, configurada: bool, geocercas: list[Geocerca]) -> dict:
    return {
        "portadora_id": carrier_id,
        "configurada": configurada,
        "geocercas": [geocerca_a_json(g) for g in geocercas],
    }


@router.get("/{carrier_id}")
async def list_geofences(carrier_id: str, uc: ConfigurarGeocercas = Depends(get_geofence_uc)):
    try:
        geocercas = await uc.listar(carrier_id)
        configurada = await uc.fue_configurada(carrier_id)
    except PortadoraNoEncontrada as error:
        raise HTTPException(status_code=404, detail="Portadora no encontrada.") from error
    return _configuracion_a_json(carrier_id, configurada, geocercas)


@router.put("/{carrier_id}")
async def replace_geofences(
    carrier_id: str,
    body: ConfiguracionGeocercasRequest,
    uc: ConfigurarGeocercas = Depends(get_geofence_uc),
):
    """Reemplaza la configuración completa: lo que no llega en la lista queda desactivado."""
    try:
        geocercas = await uc.reemplazar(
            carrier_id,
            [g.a_dominio() for g in body.geocercas],
            ids_existentes=[g.id for g in body.geocercas if g.id],
        )
    except PortadoraNoEncontrada as error:
        raise HTTPException(status_code=404, detail="Portadora no encontrada.") from error
    except GeocercaAjena as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    return _configuracion_a_json(carrier_id, True, geocercas)
