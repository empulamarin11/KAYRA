"""Retos del día y cupón de bienestar de Kawsay.

Solo refuerzo positivo: un reto sin hacer se muestra como pendiente, nunca resta puntos.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone

# Ecuador continental no cambia de hora: el día de la Portadora empieza a las 05:00 UTC.
ZONA_ECUADOR = timezone(timedelta(hours=-5))

PUNTOS_CHECK_IN = 20
PUNTOS_RESPIRACION = 40


class CuponNoDisponible(ValueError):
    """El cupón se entrega al abrir el Cofre Semanal."""


def dia_en_ecuador(momento: datetime) -> date:
    """SQLite devuelve las fechas sin zona; todas se guardan en UTC."""
    if momento.tzinfo is None:
        momento = momento.replace(tzinfo=timezone.utc)
    return momento.astimezone(ZONA_ECUADOR).date()


@dataclass(frozen=True)
class ActividadKawsay:
    """Lo que Kawsay ya sabe de una Portadora. Las fechas son None si nunca hizo la actividad."""

    portadora_id: str
    puntos_calma: int
    meta_semanal: int
    racha: int
    cofre_abierto: bool
    ultimo_check_in: datetime | None = None
    ultima_respiracion: datetime | None = None


@dataclass(frozen=True)
class RetoKawsay:
    identificador: str
    titulo: str
    descripcion: str
    puntos: int
    progreso: int
    meta: int

    @property
    def completado(self) -> bool:
        return self.progreso >= self.meta


@dataclass(frozen=True)
class TipoCupon:
    identificador: str
    titulo: str
    descripcion: str


@dataclass(frozen=True)
class EstadoCupon:
    cupon: TipoCupon
    disponible: bool
    usado_en: datetime | None = None

    @property
    def usado(self) -> bool:
        return self.usado_en is not None


CUPON_HELADO_CINE = TipoCupon(
    "helado-cine-2x1", "2×1 en helado / cine", "Ganaste este cupón por tu racha saludable."
)
CUPONES = {CUPON_HELADO_CINE.identificador: CUPON_HELADO_CINE}


def calcular_retos(actividad: ActividadKawsay, ahora: datetime) -> list[RetoKawsay]:
    hoy = dia_en_ecuador(ahora)

    def hecho_hoy(momento: datetime | None) -> int:
        return int(momento is not None and dia_en_ecuador(momento) == hoy)

    return [
        RetoKawsay(
            "check-in", "Cuenta cómo te sientes", "Haz tu check-in de hoy.",
            PUNTOS_CHECK_IN, hecho_hoy(actividad.ultimo_check_in), 1,
        ),
        RetoKawsay(
            "respiracion", "Respira a tu ritmo", "Inhala 4 s y exhala 6 s.",
            PUNTOS_RESPIRACION, hecho_hoy(actividad.ultima_respiracion), 1,
        ),
        RetoKawsay(
            "cofre", "Llega al cofre semanal", f"Junta {actividad.meta_semanal} Puntos de Calma.",
            0, min(actividad.puntos_calma, actividad.meta_semanal), actividad.meta_semanal,
        ),
    ]
