"""Modelo táctico en Lenguaje Ubicuo del contexto safety / Rikuy."""
from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass(frozen=True)
class CoordenadaGPS:
    latitud: float
    longitud: float
    etiqueta: str = ""

    def __post_init__(self) -> None:
        if not -90 <= self.latitud <= 90 or not -180 <= self.longitud <= 180:
            raise ValueError("CoordenadaGPS fuera de rango.")


@dataclass(frozen=True)
class TelemetriaBiometrica:
    frecuencia_cardiaca: int
    spo2: float
    bateria: float
    coordenada: CoordenadaGPS
    registrada_en: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    def __post_init__(self) -> None:
        if self.frecuencia_cardiaca <= 0 or not 0 <= self.spo2 <= 100 or not 0 <= self.bateria <= 100:
            raise ValueError("TelemetriaBiometrica contiene valores inválidos.")


@dataclass
class ModoSilencioso:
    activo: bool = True
    nombre: str = "Modo Silencioso"


@dataclass
class CirculoCuidado:
    identificador: str
    cuidadoras: list[object] = field(default_factory=list)

    def agregar_cuidadora(self, cuidadora: object) -> None:
        identificador = getattr(getattr(cuidadora, "identificador", None), "valor", None)
        if identificador is None:
            raise ValueError("Cuidadora inválida para CirculoCuidado.")
        if all(getattr(getattr(item, "identificador", None), "valor", None) != identificador for item in self.cuidadoras):
            self.cuidadoras.append(cuidadora)


@dataclass
class Geocerca:
    identificador: str
    nombre: str
    centro: CoordenadaGPS
    radio_metros: float
    nivel_riesgo: str = "precaucion"

    def __post_init__(self) -> None:
        if self.radio_metros <= 0:
            raise ValueError("Geocerca requiere radio positivo.")


@dataclass
class CapsulaIoT:
    """Raíz del agregado; valida latido biométrico y umbral del WatchdogContinuidad."""
    identificador: str
    portadora_id: str
    umbral_watchdog_segundos: int = 60
    ultima_telemetria: TelemetriaBiometrica | None = None
    ultimo_latido_en: datetime | None = None

    def registrar_latido(self, telemetria: TelemetriaBiometrica, instante: datetime | None = None) -> None:
        self.ultima_telemetria = telemetria
        self.ultimo_latido_en = instante or datetime.now(timezone.utc)

    def watchdog_activado(self, ahora: datetime | None = None) -> bool:
        if self.ultimo_latido_en is None:
            return True
        referencia = ahora or datetime.now(timezone.utc)
        latido = self.ultimo_latido_en
        if latido.tzinfo is None:
            latido = latido.replace(tzinfo=timezone.utc)
        return (referencia - latido).total_seconds() > self.umbral_watchdog_segundos


def crear_capsula_iot(identificador: str, portadora_id: str, umbral_watchdog_segundos: int = 60) -> CapsulaIoT:
    if umbral_watchdog_segundos <= 0:
        raise ValueError("WatchdogContinuidad requiere umbral positivo.")
    return CapsulaIoT(identificador, portadora_id, umbral_watchdog_segundos)


def crear_geocerca(identificador: str, nombre: str, centro: CoordenadaGPS, radio_metros: float, nivel_riesgo: str = "precaucion") -> Geocerca:
    return Geocerca(identificador, nombre, centro, radio_metros, nivel_riesgo)
