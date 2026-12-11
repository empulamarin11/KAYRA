"""Contratos de repositorio del contexto wellness / Kawsay."""
from typing import Protocol
from .lenguaje import PerfilBienestar


class RepositorioPerfilBienestar(Protocol):
    async def obtener_por_portadora(self, portadora_id: str) -> PerfilBienestar | None: ...
    async def guardar(self, perfil: PerfilBienestar) -> None: ...
