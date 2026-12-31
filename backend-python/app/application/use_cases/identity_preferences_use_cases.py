"""Casos de uso de identidad para la pantalla A4: tema visual y círculo familiar."""
from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Optional

from app.domain.identity.preferencias import (
    TEMA_POR_DEFECTO,
    PreferenciaVisual,
    validar_identificador,
)


class IdentidadNoEncontrada(Exception):
    """El ID no corresponde a ninguna Portadora ni Cuidadora registrada."""


class RepositorioPreferenciasPort(ABC):
    """Puerto de persistencia de las preferencias visuales."""

    @abstractmethod
    async def existe_identidad(self, identificador: str) -> bool: ...

    @abstractmethod
    async def obtener_tema(self, identificador: str) -> Optional[str]: ...

    @abstractmethod
    async def guardar_tema(self, preferencia: PreferenciaVisual) -> None: ...


class RepositorioCirculoPort(ABC):
    """Puerto de lectura del círculo familiar (Portadora ↔ Cuidadora)."""

    @abstractmethod
    async def obtener_portadora(self, identificador: str) -> Optional[dict]: ...

    @abstractmethod
    async def obtener_cuidadora(self, identificador: str) -> Optional[dict]: ...


class GestionarPreferenciasVisuales:
    """Lee y guarda el tema visual de una identidad."""

    def __init__(self, repositorio: RepositorioPreferenciasPort) -> None:
        self.repositorio = repositorio

    async def obtener(self, identificador: str) -> PreferenciaVisual:
        identificador = validar_identificador(identificador)
        if not await self.repositorio.existe_identidad(identificador):
            raise IdentidadNoEncontrada(identificador)
        tema = await self.repositorio.obtener_tema(identificador)
        return PreferenciaVisual(identificador, tema or TEMA_POR_DEFECTO)

    async def cambiar(self, identificador: str, tema: str) -> PreferenciaVisual:
        preferencia = PreferenciaVisual(identificador, tema)
        if not await self.repositorio.existe_identidad(preferencia.identificador):
            raise IdentidadNoEncontrada(preferencia.identificador)
        await self.repositorio.guardar_tema(preferencia)
        return preferencia


class ConsultarCirculoFamiliar:
    """Arma el círculo de una Portadora (RKY) o de una Cuidadora (FAM)."""

    def __init__(self, repositorio: RepositorioCirculoPort) -> None:
        self.repositorio = repositorio

    async def ejecutar(self, identificador: str) -> dict:
        identificador = validar_identificador(identificador)
        if identificador.startswith("RKY-"):
            portadora = await self.repositorio.obtener_portadora(identificador)
            if portadora is None:
                raise IdentidadNoEncontrada(identificador)
            cuidadora_id = portadora.get("vinculada_con")
            cuidadora = await self.repositorio.obtener_cuidadora(cuidadora_id) if cuidadora_id else None
            portadoras_ids = [identificador]
        else:
            cuidadora = await self.repositorio.obtener_cuidadora(identificador)
            if cuidadora is None:
                raise IdentidadNoEncontrada(identificador)
            portadoras_ids = list(cuidadora.get("portadoras", []))
            portadora = await self.repositorio.obtener_portadora(portadoras_ids[0]) if portadoras_ids else None

        return {
            "portadora": portadora,
            "cuidadora": cuidadora,
            "portadoras_vinculadas": portadoras_ids,
        }
