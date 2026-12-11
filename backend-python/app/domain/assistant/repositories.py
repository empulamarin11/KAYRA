"""Contrato de preferencias de accesibilidad del contexto assistant."""
from typing import Protocol


class RepositorioPreferenciasAccesibilidad(Protocol):
    async def obtener(self, identificador: str) -> dict | None: ...
    async def guardar(self, identificador: str, preferencias: dict) -> None: ...
