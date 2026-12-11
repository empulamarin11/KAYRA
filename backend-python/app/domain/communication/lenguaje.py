"""Modelo táctico en Lenguaje Ubicuo del contexto communication."""
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum


class GestoAfectivo(str, Enum):
    ABRAZO = "ABRAZO"
    BESO = "BESO"
    TOQUE_CALMA = "TOQUE_CALMA"


@dataclass(frozen=True)
class TranscripcionAccesible:
    texto: str
    idioma: str = "es"
    descripcion_audio: str = ""

    def __post_init__(self) -> None:
        if not self.texto.strip():
            raise ValueError("TranscripcionAccesible no puede estar vacía.")


@dataclass(frozen=True)
class NotaVoz:
    identificador: str
    url: str
    duracion_segundos: float


@dataclass(frozen=True)
class VideoCorto:
    identificador: str
    url: str
    duracion_segundos: float

    def __post_init__(self) -> None:
        if not 0 < self.duracion_segundos <= 60:
            raise ValueError("VideoCorto debe durar entre cero y 60 segundos.")


@dataclass
class SolicitudCuidado:
    identificador: str
    portadora_id: str
    cuidadora_id: str
    motivo: str
    estado: str = "pendiente"
    creada_en: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    def cambiar_estado(self, estado: str) -> None:
        if estado not in {"pendiente", "aceptada", "en_llamada", "completada"}:
            raise ValueError("Estado de SolicitudCuidado inválido.")
        self.estado = estado


def crear_gesto_afectivo(valor: str) -> GestoAfectivo:
    return GestoAfectivo(valor)


def crear_solicitud_cuidado(identificador: str, portadora_id: str, cuidadora_id: str, motivo: str) -> SolicitudCuidado:
    if not all((identificador, portadora_id, cuidadora_id, motivo)):
        raise ValueError("SolicitudCuidado requiere identidad, participantes y motivo.")
    return SolicitudCuidado(identificador, portadora_id, cuidadora_id, motivo)


def crear_nota_voz(identificador: str, url: str, duracion_segundos: float) -> NotaVoz:
    if duracion_segundos <= 0:
        raise ValueError("NotaVoz requiere duración positiva.")
    return NotaVoz(identificador, url, duracion_segundos)


def crear_video_corto(identificador: str, url: str, duracion_segundos: float) -> VideoCorto:
    if not identificador or not url:
        raise ValueError("VideoCorto requiere identidad y URL multimedia.")
    return VideoCorto(identificador, url, duracion_segundos)
