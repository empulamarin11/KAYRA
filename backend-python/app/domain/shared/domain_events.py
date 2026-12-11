"""Eventos de dominio publicados como lenguaje compartido entre mobile-web y backend."""
from dataclasses import dataclass, field
from datetime import datetime, timezone
from types import MappingProxyType
from typing import Any, Mapping


@dataclass(frozen=True)
class EventoDominio:
    carga: Mapping[str, Any]
    ocurrido_en: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    def __post_init__(self) -> None:
        object.__setattr__(self, "carga", MappingProxyType(dict(self.carga)))


@dataclass(frozen=True)
class VinculoFamiliarCreado(EventoDominio):
    tipo: str = "VinculoFamiliarCreado"


@dataclass(frozen=True)
class AlertaWatchdogActivada(EventoDominio):
    tipo: str = "AlertaWatchdogActivada"


@dataclass(frozen=True)
class GestoAfectivoEnviado(EventoDominio):
    tipo: str = "GestoAfectivoEnviado"


@dataclass(frozen=True)
class MensajeMultimodalCompartido(EventoDominio):
    tipo: str = "MensajeMultimodalCompartido"


@dataclass(frozen=True)
class RutinaCalmaCompletada(EventoDominio):
    tipo: str = "RutinaCalmaCompletada"


@dataclass(frozen=True)
class CuponBienestarCanjeado(EventoDominio):
    tipo: str = "CuponBienestarCanjeado"
