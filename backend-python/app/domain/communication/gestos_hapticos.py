"""Submódulo aislado de gestos hápticos (communication, adaptador háptico delimitado).

Define qué vibración corresponde a cada GestoAfectivo (toque, abrazo, beso) y el
ciclo de vida de un envío. El envío *se solicita*; sólo se marca ENTREGADO cuando
la cápsula envía un acuse. Si no llega a tiempo queda SIN_ACUSE, nunca "vibró".

No importa el contexto safety ni ningún transporte: el caso de uso traduce el
patrón al formato que ejecuta la CapsulaIoT.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta
from enum import Enum

from .lenguaje import GestoAfectivo

TIEMPO_MAXIMO_ACUSE = timedelta(seconds=15)


def _exigir_zona(instante: datetime, nombre: str) -> None:
    if not isinstance(instante, datetime) or instante.tzinfo is None:
        raise ValueError(f"{nombre} debe ser un datetime con zona horaria.")


@dataclass(frozen=True)
class PatronVibracion:
    """Secuencia de pulsos (en milisegundos) que se reproduce en el motor háptico."""

    pulsos: int
    encendido_ms: int
    apagado_ms: int
    intensidad: int = 255  # PWM 0-255

    def __post_init__(self) -> None:
        if not 1 <= self.pulsos <= 10:
            raise ValueError("Un patrón admite entre 1 y 10 pulsos.")
        if not 50 <= self.encendido_ms <= 2000 or not 0 <= self.apagado_ms <= 2000:
            raise ValueError("Duraciones de vibración fuera de rango.")
        if not 0 < self.intensidad <= 255:
            raise ValueError("La intensidad debe estar entre 1 y 255.")

    @property
    def duracion_total_ms(self) -> int:
        return self.pulsos * self.encendido_ms + (self.pulsos - 1) * self.apagado_ms


# Cada gesto se distingue por el tacto, no sólo por la pantalla.
PATRONES_POR_GESTO: dict[GestoAfectivo, PatronVibracion] = {
    # Toque de calma: dos pulsos suaves y cortos.
    GestoAfectivo.TOQUE_CALMA: PatronVibracion(pulsos=2, encendido_ms=220, apagado_ms=160, intensidad=170),
    # Abrazo: un pulso largo y envolvente.
    GestoAfectivo.ABRAZO: PatronVibracion(pulsos=1, encendido_ms=1200, apagado_ms=0, intensidad=200),
    # Beso: tres pulsos rápidos.
    GestoAfectivo.BESO: PatronVibracion(pulsos=3, encendido_ms=90, apagado_ms=90, intensidad=255),
}


def patron_para(gesto: GestoAfectivo | str) -> PatronVibracion:
    return PATRONES_POR_GESTO[GestoAfectivo(gesto)]


class EstadoEnvioGesto(str, Enum):
    SOLICITADO = "solicitado"
    ENTREGADO = "entregado"
    FALLIDO = "fallido"
    SIN_ACUSE = "sin_acuse"


@dataclass
class EnvioGestoHaptico:
    identificador: str
    gesto: GestoAfectivo
    remitente_id: str
    destinatario_id: str
    solicitado_en: datetime
    estado: EstadoEnvioGesto = EstadoEnvioGesto.SOLICITADO
    confirmado_en: datetime | None = None
    motivo_fallo: str = ""
    patron: PatronVibracion = field(init=False)

    def __post_init__(self) -> None:
        if not self.identificador or not self.remitente_id or not self.destinatario_id:
            raise ValueError("El envío requiere identificador, remitente y destinatario.")
        if self.remitente_id == self.destinatario_id:
            raise ValueError("Un gesto no puede enviarse a sí mismo.")
        _exigir_zona(self.solicitado_en, "solicitado_en")
        self.gesto = GestoAfectivo(self.gesto)
        self.patron = patron_para(self.gesto)

    @property
    def finalizado(self) -> bool:
        return self.estado is not EstadoEnvioGesto.SOLICITADO

    def confirmar_entrega(self, instante: datetime) -> None:
        """Acuse de la cápsula: la vibración se ejecutó."""
        _exigir_zona(instante, "instante")
        if self.finalizado:
            raise ValueError(f"El envío ya está {self.estado.value}.")
        if instante < self.solicitado_en:
            raise ValueError("El acuse no puede ser anterior a la solicitud.")
        self.estado = EstadoEnvioGesto.ENTREGADO
        self.confirmado_en = instante

    def marcar_fallo(self, motivo: str) -> None:
        if self.finalizado:
            raise ValueError(f"El envío ya está {self.estado.value}.")
        self.estado = EstadoEnvioGesto.FALLIDO
        self.motivo_fallo = motivo or "sin detalle"

    def evaluar_tiempo_acuse(self, ahora: datetime, limite: timedelta = TIEMPO_MAXIMO_ACUSE) -> bool:
        """Devuelve True si el envío pasó a SIN_ACUSE en esta evaluación."""
        _exigir_zona(ahora, "ahora")
        if self.estado is EstadoEnvioGesto.SOLICITADO and ahora - self.solicitado_en > limite:
            self.estado = EstadoEnvioGesto.SIN_ACUSE
            return True
        return False