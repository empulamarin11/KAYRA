"""Objetos de valor del contexto safety / Rikuy.

Todos son inmutables (``frozen=True``) y se validan al construirse. El dominio no
conoce el protocolo del ESP32, los sensores físicos ni el transporte HTTP: esos
detalles se traducen en la ACL de infraestructura antes de llegar aquí.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from enum import Enum


def exigir_instante_con_zona(instante: datetime, nombre: str) -> None:
    """Rechaza instantes sin zona horaria para evitar comparaciones ambiguas."""
    if not isinstance(instante, datetime) or instante.tzinfo is None:
        raise ValueError(f"{nombre} debe ser un datetime con zona horaria.")


class OrigenUbicacion(str, Enum):
    """Fuente explícita de la coordenada; nunca se asume que es GPS en vivo."""

    MODULO_GPS = "modulo_gps"
    TELEFONO = "telefono"
    RESPALDO_CONFIGURADO = "respaldo_configurado"
    DESCONOCIDO = "desconocido"


class EstadoLectura(str, Enum):
    """Calidad de una lectura de sensor."""

    VALIDA = "valida"
    AUSENTE = "ausente"
    ULTIMO_CONOCIDO = "ultimo_conocido"
    SIN_CONTACTO = "sin_contacto"
    NO_VALIDADA = "no_validada"


@dataclass(frozen=True)
class RangoFisiologico:
    minimo: float
    maximo: float

    def contiene(self, valor: float) -> bool:
        return self.minimo <= valor <= self.maximo


RANGO_FRECUENCIA_CARDIACA = RangoFisiologico(30, 220)
RANGO_SPO2 = RangoFisiologico(50, 100)
RANGO_BATERIA = RangoFisiologico(0, 100)


@dataclass(frozen=True)
class CoordenadaGPS:
    latitud: float
    longitud: float
    etiqueta: str = ""
    origen: OrigenUbicacion = OrigenUbicacion.DESCONOCIDO
    precision_metros: float | None = None

    def __post_init__(self) -> None:
        if not -90 <= self.latitud <= 90 or not -180 <= self.longitud <= 180:
            raise ValueError("CoordenadaGPS fuera de rango.")
        if self.precision_metros is not None and self.precision_metros < 0:
            raise ValueError("La precisión de la CoordenadaGPS no puede ser negativa.")

    @property
    def es_respaldo(self) -> bool:
        return self.origen in (OrigenUbicacion.RESPALDO_CONFIGURADO, OrigenUbicacion.DESCONOCIDO)


@dataclass(frozen=True)
class LecturaSensor:
    """Valor de un sensor junto con su estado de calidad.

    Reglas:
    - ``VALIDA`` y ``NO_VALIDADA`` exigen valor dentro del rango fisiológico.
    - ``ULTIMO_CONOCIDO`` exige valor y el instante en que se midió.
    - ``AUSENTE`` y ``SIN_CONTACTO`` no llevan valor.
    """

    estado: EstadoLectura
    valor: float | None = None
    medida_en: datetime | None = None

    def __post_init__(self) -> None:
        if self.estado in (EstadoLectura.AUSENTE, EstadoLectura.SIN_CONTACTO):
            if self.valor is not None:
                raise ValueError(f"Una lectura {self.estado.value} no puede llevar valor.")
            return
        if self.valor is None:
            raise ValueError(f"Una lectura {self.estado.value} requiere valor.")
        if self.estado is EstadoLectura.ULTIMO_CONOCIDO:
            if self.medida_en is None:
                raise ValueError("Una lectura ULTIMO_CONOCIDO requiere el instante de medición.")
        if self.medida_en is not None:
            exigir_instante_con_zona(self.medida_en, "medida_en")

    @property
    def es_confiable(self) -> bool:
        """Sólo una lectura válida puede usarse para decisiones clínicas o de alerta."""
        return self.estado is EstadoLectura.VALIDA

    @classmethod
    def valida(cls, valor: float, rango: RangoFisiologico, medida_en: datetime | None = None) -> "LecturaSensor":
        if not rango.contiene(valor):
            raise ValueError(f"Lectura {valor} fuera del rango [{rango.minimo}, {rango.maximo}].")
        return cls(EstadoLectura.VALIDA, float(valor), medida_en)

    @classmethod
    def no_validada(cls, valor: float, rango: RangoFisiologico) -> "LecturaSensor":
        """Valor reportado por un algoritmo aún no validado (p. ej. SpO₂ de demostración)."""
        if not rango.contiene(valor):
            raise ValueError(f"Lectura {valor} fuera del rango [{rango.minimo}, {rango.maximo}].")
        return cls(EstadoLectura.NO_VALIDADA, float(valor))

    @classmethod
    def ultimo_conocido(cls, valor: float, medida_en: datetime) -> "LecturaSensor":
        return cls(EstadoLectura.ULTIMO_CONOCIDO, float(valor), medida_en)

    @classmethod
    def ausente(cls) -> "LecturaSensor":
        return cls(EstadoLectura.AUSENTE)

    @classmethod
    def sin_contacto(cls) -> "LecturaSensor":
        return cls(EstadoLectura.SIN_CONTACTO)


@dataclass(frozen=True)
class MuestraAceleracion:
    """Magnitud del vector de aceleración (en g) en un instante."""

    magnitud_g: float
    instante: datetime

    def __post_init__(self) -> None:
        if self.magnitud_g < 0:
            raise ValueError("La magnitud de aceleración no puede ser negativa.")
        exigir_instante_con_zona(self.instante, "instante")


@dataclass(frozen=True)
class TelemetriaBiometrica:
    """Lectura completa emitida por la CapsulaIoT.

    ``registrada_en`` es el instante del dispositivo; ``identificador_lectura``
    permite descartar reenvíos (idempotencia).
    """

    identificador_lectura: str
    capsula_id: str
    registrada_en: datetime
    frecuencia_cardiaca: LecturaSensor
    spo2: LecturaSensor
    bateria: LecturaSensor
    coordenada: CoordenadaGPS | None = None
    muestras_aceleracion: tuple[MuestraAceleracion, ...] = ()
    caida_confirmada_por_dispositivo: bool = False
    boton_panico_presionado: bool = False

    def __post_init__(self) -> None:
        if not self.identificador_lectura or not self.capsula_id:
            raise ValueError("TelemetriaBiometrica requiere identificador de lectura y de cápsula.")
        exigir_instante_con_zona(self.registrada_en, "registrada_en")
        object.__setattr__(self, "muestras_aceleracion", tuple(self.muestras_aceleracion))
        for lectura, rango, nombre in (
            (self.frecuencia_cardiaca, RANGO_FRECUENCIA_CARDIACA, "frecuencia cardíaca"),
            (self.spo2, RANGO_SPO2, "SpO₂"),
            (self.bateria, RANGO_BATERIA, "batería"),
        ):
            if not isinstance(lectura, LecturaSensor):
                raise TypeError(f"La {nombre} debe ser una LecturaSensor.")
            if lectura.valor is not None and not rango.contiene(lectura.valor):
                raise ValueError(f"La {nombre} está fuera de rango.")


@dataclass(frozen=True)
class PatronHaptico:
    """Patrón de vibración que la cápsula sabe ejecutar.

    Qué gesto afectivo usa cada patrón lo decide ``communication.gestos_hapticos``.
    """

    nombre: str
    pulsos: int
    encendido_ms: int
    apagado_ms: int = 0

    def __post_init__(self) -> None:
        if not self.nombre:
            raise ValueError("PatronHaptico requiere nombre.")
        if not 1 <= self.pulsos <= 10:
            raise ValueError("PatronHaptico admite entre 1 y 10 pulsos.")
        if not 50 <= self.encendido_ms <= 2000:
            raise ValueError("El encendido debe durar entre 50 y 2000 ms.")
        if not 0 <= self.apagado_ms <= 2000:
            raise ValueError("El apagado debe durar entre 0 y 2000 ms.")