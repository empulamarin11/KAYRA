"""WatchdogContinuidad: supervisa los latidos de la CapsulaIoT.

Distingue la *expiración del latido* (pérdida de señal) de las alertas por caída.
Transiciones permitidas:

    SIN_LATIDOS --latido--> EN_LINEA --(sin latido > umbral)--> EXPIRADO
                               ^                                   |
                               +--------------latido---------------+

Una expiración se informa una sola vez; evaluar de nuevo un watchdog ya
EXPIRADO no produce otra alerta.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from enum import Enum

from .valores import CoordenadaGPS, exigir_instante_con_zona

UMBRAL_WATCHDOG_SEGUNDOS = 60


class EstadoContinuidad(str, Enum):
    SIN_LATIDOS = "sin_latidos"
    EN_LINEA = "en_linea"
    EXPIRADO = "expirado"


class Transicion(str, Enum):
    NINGUNA = "ninguna"
    PRIMER_LATIDO = "primer_latido"
    EXPIRO = "expiro"
    RESTAURADO = "restaurado"


@dataclass
class WatchdogContinuidad:
    capsula_id: str
    umbral_segundos: int = UMBRAL_WATCHDOG_SEGUNDOS
    estado: EstadoContinuidad = EstadoContinuidad.SIN_LATIDOS
    ultimo_latido_en: datetime | None = None
    ultima_coordenada_conocida: CoordenadaGPS | None = None

    def __post_init__(self) -> None:
        if not self.capsula_id:
            raise ValueError("WatchdogContinuidad requiere cápsula.")
        if self.umbral_segundos <= 0:
            raise ValueError("WatchdogContinuidad requiere umbral positivo.")
        if self.ultimo_latido_en is not None:
            exigir_instante_con_zona(self.ultimo_latido_en, "ultimo_latido_en")

    def segundos_sin_latido(self, ahora: datetime) -> int | None:
        exigir_instante_con_zona(ahora, "ahora")
        if self.ultimo_latido_en is None:
            return None
        return max(0, int((ahora - self.ultimo_latido_en).total_seconds()))

    def registrar_latido(self, instante: datetime, coordenada: CoordenadaGPS | None = None) -> Transicion:
        """Registra un latido. Un latido más antiguo que el último se ignora."""
        exigir_instante_con_zona(instante, "instante")
        if self.ultimo_latido_en is not None and instante < self.ultimo_latido_en:
            return Transicion.NINGUNA
        estado_previo = self.estado
        self.ultimo_latido_en = instante
        if coordenada is not None:
            self.ultima_coordenada_conocida = coordenada
        self.estado = EstadoContinuidad.EN_LINEA
        if estado_previo is EstadoContinuidad.EXPIRADO:
            return Transicion.RESTAURADO
        if estado_previo is EstadoContinuidad.SIN_LATIDOS:
            return Transicion.PRIMER_LATIDO
        return Transicion.NINGUNA

    def evaluar(self, ahora: datetime) -> Transicion:
        """Pasa a EXPIRADO sólo una vez cuando se supera el umbral."""
        if self.estado is not EstadoContinuidad.EN_LINEA:
            return Transicion.NINGUNA
        segundos = self.segundos_sin_latido(ahora)
        if segundos is not None and segundos > self.umbral_segundos:
            self.estado = EstadoContinuidad.EXPIRADO
            return Transicion.EXPIRO
        return Transicion.NINGUNA