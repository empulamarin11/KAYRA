"""AlertaSeguridad y política de deduplicación."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta
from enum import Enum
from typing import Iterable

from .valores import CoordenadaGPS, exigir_instante_con_zona


class TipoAlerta(str, Enum):
    CAIDA = "caida"
    GEOCERCA = "geocerca"
    WATCHDOG = "watchdog"
    BOTON_PANICO = "boton_panico"


class Severidad(str, Enum):
    INFORMATIVA = "informativa"
    ADVERTENCIA = "advertencia"
    CRITICA = "critica"


class EstadoAlerta(str, Enum):
    ABIERTA = "abierta"
    RECONOCIDA = "reconocida"
    CERRADA = "cerrada"


SEVERIDAD_POR_TIPO = {
    TipoAlerta.CAIDA: Severidad.CRITICA,
    TipoAlerta.BOTON_PANICO: Severidad.CRITICA,
    TipoAlerta.GEOCERCA: Severidad.ADVERTENCIA,
    TipoAlerta.WATCHDOG: Severidad.ADVERTENCIA,
}


@dataclass
class AlertaSeguridad:
    identificador: str
    capsula_id: str
    portadora_id: str
    tipo: TipoAlerta
    clave_deduplicacion: str
    creada_en: datetime
    coordenada: CoordenadaGPS | None = None
    severidad: Severidad = field(default=Severidad.ADVERTENCIA)
    estado: EstadoAlerta = EstadoAlerta.ABIERTA

    def __post_init__(self) -> None:
        if not self.identificador or not self.capsula_id or not self.portadora_id:
            raise ValueError("AlertaSeguridad requiere identificador, cápsula y Portadora.")
        exigir_instante_con_zona(self.creada_en, "creada_en")

    @property
    def esta_abierta(self) -> bool:
        return self.estado is EstadoAlerta.ABIERTA

    def reconocer(self) -> None:
        if self.estado is EstadoAlerta.CERRADA:
            raise ValueError("No se puede reconocer una alerta cerrada.")
        self.estado = EstadoAlerta.RECONOCIDA

    def cerrar(self) -> None:
        self.estado = EstadoAlerta.CERRADA


def clave_deduplicacion(tipo: TipoAlerta, capsula_id: str, detalle: str = "") -> str:
    return f"{tipo.value}:{capsula_id}:{detalle}" if detalle else f"{tipo.value}:{capsula_id}"


@dataclass(frozen=True)
class PoliticaDeduplicacion:
    """Ventana durante la cual una alerta con la misma clave no se repite."""

    ventanas: dict = field(
        default_factory=lambda: {
            TipoAlerta.CAIDA: timedelta(minutes=2),
            TipoAlerta.BOTON_PANICO: timedelta(seconds=30),
            TipoAlerta.GEOCERCA: timedelta(minutes=10),
            # El watchdog ya se deduplica por su máquina de estados.
            TipoAlerta.WATCHDOG: timedelta(0),
        }
    )

    def es_duplicada(self, clave: str, tipo: TipoAlerta, instante: datetime, alertas: Iterable[AlertaSeguridad]) -> bool:
        ventana = self.ventanas.get(tipo, timedelta(0))
        return any(
            a.clave_deduplicacion == clave and a.estado is not EstadoAlerta.CERRADA and instante - a.creada_en < ventana
            for a in alertas
        )