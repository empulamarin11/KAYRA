"""Eventos de dominio del contexto safety / Rikuy.

Son estructuras inmutables con tipo, versión, instante y carga tipada. El dominio
sólo los crea; la aplicación decide cuándo persistirlos (outbox) y un adaptador de
infraestructura los publica después del commit.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import datetime
from typing import Any, ClassVar

from .valores import exigir_instante_con_zona


@dataclass(frozen=True, kw_only=True)
class EventoSafety:
    tipo: ClassVar[str] = "EventoSafety"
    version: ClassVar[int] = 1

    capsula_id: str
    portadora_id: str
    ocurrido_en: datetime

    def __post_init__(self) -> None:
        if not self.capsula_id or not self.portadora_id:
            raise ValueError(f"{self.tipo} requiere cápsula y Portadora.")
        exigir_instante_con_zona(self.ocurrido_en, "ocurrido_en")

    def carga(self) -> dict[str, Any]:
        """Carga serializable; el adaptador de publicación la traduce al contrato externo."""
        datos = asdict(self)
        datos["ocurrido_en"] = self.ocurrido_en.isoformat()
        return datos


@dataclass(frozen=True, kw_only=True)
class TelemetriaRecibida(EventoSafety):
    tipo: ClassVar[str] = "TelemetriaRecibida"
    identificador_lectura: str
    nivel_riesgo_geocerca: str


@dataclass(frozen=True, kw_only=True)
class AlertaCaidaDetectada(EventoSafety):
    tipo: ClassVar[str] = "AlertaCaidaDetectada"
    alerta_id: str
    pico_g: float | None = None


@dataclass(frozen=True, kw_only=True)
class AlertaCaidaCancelada(EventoSafety):
    """La Portadora confirmó "Estoy bien": la alerta de caída se cierra y la familia se tranquiliza."""
    tipo: ClassVar[str] = "AlertaCaidaCancelada"
    alerta_id: str


@dataclass(frozen=True, kw_only=True)
class AlertaGeocercaActivada(EventoSafety):
    tipo: ClassVar[str] = "AlertaGeocercaActivada"
    alerta_id: str
    geocerca_id: str
    nombre_geocerca: str


@dataclass(frozen=True, kw_only=True)
class BotonPanicoActivado(EventoSafety):
    tipo: ClassVar[str] = "BotonPanicoActivado"
    alerta_id: str


@dataclass(frozen=True, kw_only=True)
class WatchdogExpirado(EventoSafety):
    tipo: ClassVar[str] = "WatchdogExpirado"
    alerta_id: str
    segundos_sin_latido: int
    ultimo_latido_en: str | None = None


@dataclass(frozen=True, kw_only=True)
class WatchdogRestaurado(EventoSafety):
    tipo: ClassVar[str] = "WatchdogRestaurado"
    segundos_sin_latido: int


@dataclass(frozen=True, kw_only=True)
class GestoHapticoSolicitado(EventoSafety):
    tipo: ClassVar[str] = "GestoHapticoSolicitado"
    solicitud_id: str
    patron: str
    pulsos: int
    encendido_ms: int
    apagado_ms: int
    solicitado_por: str = field(default="")