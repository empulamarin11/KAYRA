"""Experiencia Kawsay: retos del día y cupones (prefijo ``/wellness-experience``).

El Integrante 1 lo registra en ``main.py`` con ``app.include_router(router)``.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.wellness_experience_use_cases import (
    CuponDesconocido,
    GestionarExperienciaKawsay,
    PortadoraSinPerfil,
)
from app.domain.wellness.experiencia import CuponNoDisponible
from app.infrastructure.persistence.wellness_experience_repository import SqliteExperienciaKawsay
from app.interfaces.api.dependencies import get_db_session
from app.interfaces.api.wellness_experience_schemas import CuponResponse, ExperienciaResponse

router = APIRouter(prefix="/wellness-experience", tags=["Wellness · Retos y cupones Kawsay"])


def get_experiencia_uc(sesion: AsyncSession = Depends(get_db_session)) -> GestionarExperienciaKawsay:
    return GestionarExperienciaKawsay(SqliteExperienciaKawsay(sesion))


@router.get("/{carrier_id}", response_model=ExperienciaResponse)
async def get_experience(carrier_id: str, uc: GestionarExperienciaKawsay = Depends(get_experiencia_uc)):
    try:
        return ExperienciaResponse.desde_dominio(await uc.consultar(carrier_id))
    except PortadoraSinPerfil as error:
        raise HTTPException(status_code=404, detail="Portadora no encontrada.") from error


@router.post("/{carrier_id}/coupons/{coupon_id}/redeem", response_model=CuponResponse)
async def redeem_coupon(
    carrier_id: str, coupon_id: str, uc: GestionarExperienciaKawsay = Depends(get_experiencia_uc)
):
    try:
        return CuponResponse.desde_dominio(await uc.probar_canje(carrier_id, coupon_id))
    except PortadoraSinPerfil as error:
        raise HTTPException(status_code=404, detail="Portadora no encontrada.") from error
    except CuponDesconocido as error:
        raise HTTPException(status_code=404, detail="Cupón no encontrado.") from error
    except CuponNoDisponible as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
