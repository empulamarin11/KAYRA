"""Respuestas de ``/wellness-experience``."""
from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel

from app.application.use_cases.wellness_experience_use_cases import ExperienciaKawsay
from app.domain.wellness.experiencia import EstadoCupon


class RetoResponse(BaseModel):
    id: str
    titulo: str
    descripcion: str
    puntos: int
    progreso: int
    meta: int
    completado: bool


class CuponResponse(BaseModel):
    id: str
    titulo: str
    descripcion: str
    disponible: bool
    usado: bool
    usado_en: datetime | None

    @classmethod
    def desde_dominio(cls, estado: EstadoCupon) -> "CuponResponse":
        return cls(
            id=estado.cupon.identificador,
            titulo=estado.cupon.titulo,
            descripcion=estado.cupon.descripcion,
            disponible=estado.disponible,
            usado=estado.usado,
            usado_en=estado.usado_en,
        )


class ExperienciaResponse(BaseModel):
    portadora_id: str
    puntos_calma: int
    meta_semanal: int
    racha: int
    retos: list[RetoResponse]
    cupones: list[CuponResponse]

    @classmethod
    def desde_dominio(cls, experiencia: ExperienciaKawsay) -> "ExperienciaResponse":
        actividad = experiencia.actividad
        return cls(
            portadora_id=actividad.portadora_id,
            puntos_calma=actividad.puntos_calma,
            meta_semanal=actividad.meta_semanal,
            racha=actividad.racha,
            retos=[
                RetoResponse(
                    id=r.identificador, titulo=r.titulo, descripcion=r.descripcion, puntos=r.puntos,
                    progreso=r.progreso, meta=r.meta, completado=r.completado,
                )
                for r in experiencia.retos
            ],
            cupones=[CuponResponse.desde_dominio(c) for c in experiencia.cupones],
        )
