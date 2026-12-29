"""Identidad · pantalla A4 (prefijo ``/identity``): tema visual y círculo familiar.

Contrato que ya usan los adaptadores del frontend:
- ``IdentityThemeAdapter`` y ``CircleIdentityApiAdapter``: ``GET/PUT /identity/preferences/{id}``.
- ``CircleIdentityApiAdapter``: ``GET /identity/circle/{id}``.
"""
from __future__ import annotations

from contextlib import contextmanager
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.identity_preferences_use_cases import (
    ConsultarCirculoFamiliar,
    GestionarPreferenciasVisuales,
    IdentidadNoEncontrada,
)
from app.domain.identity.preferencias import TEMAS_VISUALES
from app.infrastructure.persistence.identity_preferences_sqlite import (
    SqliteCirculoFamiliar,
    SqlitePreferenciasVisuales,
)
from app.interfaces.api.dependencies import get_db_session

router = APIRouter(prefix="/identity", tags=["Identity · Mi ID y privacidad"])


class PreferenciaVisualRequest(BaseModel):
    """Acepta ``tema`` (frontend en español) o ``theme`` (ACL del asistente)."""

    tema: Optional[str] = None
    theme: Optional[str] = None


def get_preferencias_uc(sesion: AsyncSession = Depends(get_db_session)) -> GestionarPreferenciasVisuales:
    return GestionarPreferenciasVisuales(SqlitePreferenciasVisuales(sesion))


def get_circulo_uc(sesion: AsyncSession = Depends(get_db_session)) -> ConsultarCirculoFamiliar:
    return ConsultarCirculoFamiliar(SqliteCirculoFamiliar(sesion))


@contextmanager
def _errores_http():
    try:
        yield
    except IdentidadNoEncontrada as error:
        raise HTTPException(status_code=404, detail="Identidad no encontrada.") from error
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


def _preferencia_a_json(preferencia) -> dict:
    return {
        "unique_id": preferencia.identificador,
        "theme": preferencia.tema,
        "tema": preferencia.tema,
        "available_themes": list(TEMAS_VISUALES),
    }


@router.get("/preferences/{unique_id}")
async def obtener_preferencias(unique_id: str, uc: GestionarPreferenciasVisuales = Depends(get_preferencias_uc)):
    with _errores_http():
        return _preferencia_a_json(await uc.obtener(unique_id))


@router.put("/preferences/{unique_id}")
async def guardar_preferencias(
    unique_id: str,
    body: PreferenciaVisualRequest,
    uc: GestionarPreferenciasVisuales = Depends(get_preferencias_uc),
):
    with _errores_http():
        return _preferencia_a_json(await uc.cambiar(unique_id, body.tema or body.theme or ""))


def _persona_a_json(persona: Optional[dict]) -> Optional[dict]:
    if persona is None:
        return None
    datos = {"unique_id": persona["identificador"], "full_name": persona["nombre"]}
    if "relacion" in persona:
        datos["relationship"] = persona["relacion"]
    return datos


@router.get("/circle/{unique_id}")
async def obtener_circulo(unique_id: str, uc: ConsultarCirculoFamiliar = Depends(get_circulo_uc)):
    with _errores_http():
        circulo = await uc.ejecutar(unique_id)
    portadora = _persona_a_json(circulo["portadora"])
    cuidadora = _persona_a_json(circulo["cuidadora"])
    return {
        "carrier_id": portadora["unique_id"] if portadora else None,
        "caregiver_id": cuidadora["unique_id"] if cuidadora else None,
        "carrier": portadora,
        "caregiver": cuidadora,
        "linked_carrier_ids": circulo["portadoras_vinculadas"],
    }
