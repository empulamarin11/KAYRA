"""Casos de uso para configurar las geocercas de una Portadora (contexto safety)."""
from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Sequence

from app.domain.safety.geocercas import Geocerca


class PortadoraNoEncontrada(LookupError):
    """La Portadora indicada no está registrada."""


class GeocercaAjena(ValueError):
    """Se intentó guardar una geocerca que ya no pertenece a la configuración vigente."""


class RepositorioConfiguracionGeocercasPort(ABC):
    @abstractmethod
    async def existe_portadora(self, portadora_id: str) -> bool: ...

    @abstractmethod
    async def listar(self, portadora_id: str) -> list[Geocerca]: ...

    @abstractmethod
    async def fue_configurada(self, portadora_id: str) -> bool:
        """Distingue "nunca configuró geocercas" de "las retiró todas"."""

    @abstractmethod
    async def reemplazar(self, portadora_id: str, geocercas: Sequence[Geocerca]) -> None:
        """Deja activas únicamente las geocercas recibidas, en una sola transacción."""


class ConfigurarGeocercas:
    def __init__(self, repositorio: RepositorioConfiguracionGeocercasPort) -> None:
        self.repositorio = repositorio

    async def listar(self, portadora_id: str) -> list[Geocerca]:
        await self._exigir_portadora(portadora_id)
        return await self.repositorio.listar(portadora_id)

    async def fue_configurada(self, portadora_id: str) -> bool:
        return await self.repositorio.fue_configurada(portadora_id)

    async def reemplazar(
        self, portadora_id: str, geocercas: Sequence[Geocerca], ids_existentes: Sequence[str] = ()
    ) -> list[Geocerca]:
        """``ids_existentes`` son los identificadores enviados por el cliente, no los recién generados."""
        await self._exigir_portadora(portadora_id)
        vigentes = {g.identificador for g in await self.repositorio.listar(portadora_id)}
        if len(set(ids_existentes)) != len(ids_existentes) or not set(ids_existentes) <= vigentes:
            raise GeocercaAjena("Las geocercas cambiaron. Vuelve a cargarlas antes de guardar.")
        await self.repositorio.reemplazar(portadora_id, geocercas)
        return await self.repositorio.listar(portadora_id)

    async def _exigir_portadora(self, portadora_id: str) -> None:
        if not await self.repositorio.existe_portadora(portadora_id):
            raise PortadoraNoEncontrada(portadora_id)
