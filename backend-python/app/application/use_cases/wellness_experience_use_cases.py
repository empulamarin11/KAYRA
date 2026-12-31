"""Casos de uso de la experiencia Kawsay: retos del día y cupones de bienestar."""
from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timezone

from app.domain.wellness.experiencia import (
    CUPONES,
    ActividadKawsay,
    CuponNoDisponible,
    EstadoCupon,
    RetoKawsay,
    calcular_retos,
)


class PortadoraSinPerfil(LookupError):
    """La Portadora no tiene perfil de bienestar."""


class CuponDesconocido(LookupError):
    """El cupón no está en el catálogo."""


class RepositorioExperienciaPort(ABC):
    @abstractmethod
    async def obtener_actividad(self, portadora_id: str) -> ActividadKawsay | None: ...

    @abstractmethod
    async def cupones_usados(self, portadora_id: str) -> dict[str, datetime]: ...

    @abstractmethod
    async def marcar_cupon_usado(self, portadora_id: str, cupon_id: str, usado_en: datetime) -> datetime:
        """Devuelve la fecha guardada: si ya estaba usado, conserva la primera."""


@dataclass(frozen=True)
class ExperienciaKawsay:
    actividad: ActividadKawsay
    retos: list[RetoKawsay]
    cupones: list[EstadoCupon]


class GestionarExperienciaKawsay:
    def __init__(
        self,
        repositorio: RepositorioExperienciaPort,
        reloj: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
    ) -> None:
        self.repositorio = repositorio
        self.reloj = reloj

    async def consultar(self, portadora_id: str) -> ExperienciaKawsay:
        actividad = await self._actividad(portadora_id)
        usados = await self.repositorio.cupones_usados(portadora_id)
        return ExperienciaKawsay(
            actividad=actividad,
            retos=calcular_retos(actividad, self.reloj()),
            cupones=[EstadoCupon(c, actividad.cofre_abierto, usados.get(c.identificador)) for c in CUPONES.values()],
        )

    async def probar_canje(self, portadora_id: str, cupon_id: str) -> EstadoCupon:
        """Marca el cupón como usado. Es una demostración: ningún comercio aplica el descuento."""
        cupon = CUPONES.get(cupon_id)
        if cupon is None:
            raise CuponDesconocido(cupon_id)
        actividad = await self._actividad(portadora_id)
        if not actividad.cofre_abierto:
            raise CuponNoDisponible("Abre tu cofre semanal para usar este cupón.")
        usado_en = await self.repositorio.marcar_cupon_usado(portadora_id, cupon_id, self.reloj())
        return EstadoCupon(cupon, True, usado_en)

    async def _actividad(self, portadora_id: str) -> ActividadKawsay:
        actividad = await self.repositorio.obtener_actividad(portadora_id)
        if actividad is None:
            raise PortadoraSinPerfil(portadora_id)
        return actividad
