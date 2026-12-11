"""Contratos de repositorio del contexto safety / Rikuy."""
from typing import Protocol
from .lenguaje import CapsulaIoT, TelemetriaBiometrica


class RepositorioCapsulaIoT(Protocol):
    async def obtener_por_portadora(self, portadora_id: str) -> CapsulaIoT | None: ...
    async def registrar_telemetria(self, lectura: TelemetriaBiometrica) -> None: ...
