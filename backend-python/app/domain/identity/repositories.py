"""Contratos de repositorio del contexto identity."""
from typing import Protocol
from .lenguaje import IdentificadorVinculo, VinculoFamiliar


class RepositorioVinculoFamiliar(Protocol):
    async def obtener(self, identificador: IdentificadorVinculo) -> VinculoFamiliar | None: ...
    async def guardar(self, vinculo: VinculoFamiliar) -> None: ...
