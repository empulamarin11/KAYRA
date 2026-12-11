"""Contratos de repositorio del contexto communication."""
from typing import Protocol
from .lenguaje import SolicitudCuidado


class RepositorioSolicitudCuidado(Protocol):
    async def guardar(self, solicitud: SolicitudCuidado) -> None: ...
    async def listar_pendientes(self, portadora_id: str) -> list[SolicitudCuidado]: ...
