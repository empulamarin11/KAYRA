"""Lenguaje Ubicuo del contexto safety / Rikuy (modelo canónico en español).

Este módulo reúne los términos públicos del contexto. Los modelos en inglés de
``entities.py`` y ``services.py`` son legado: sólo los usan los adaptadores
actuales y se retiran cuando los casos de uso migren a este modelo.
"""
from __future__ import annotations

from dataclasses import dataclass, field

from .alertas import AlertaSeguridad, EstadoAlerta, PoliticaDeduplicacion, Severidad, TipoAlerta
from .capsula import CapsulaIoT
from .deteccion_caida import DecisionCaida, DetectorCaida, EstadoCaida, PoliticaDeteccionCaida
from .geocercas import EvaluadorGeocercas, Geocerca, NivelRiesgo, ResultadoGeocerca, distancia_haversine_metros
from .valores import (
    CoordenadaGPS,
    EstadoLectura,
    LecturaSensor,
    MuestraAceleracion,
    OrigenUbicacion,
    PatronHaptico,
    TelemetriaBiometrica,
)
from .watchdog import UMBRAL_WATCHDOG_SEGUNDOS, EstadoContinuidad, WatchdogContinuidad


@dataclass
class ModoSilencioso:
    """Modo discreto de presentación. No desactiva la continuidad ni las alertas."""

    activo: bool = True
    nombre: str = "Modo Silencioso"


@dataclass
class CirculoCuidado:
    """Pendiente de ubicar en el mapa de contexto (safety vs. identity/assistant).

    Safety sólo conserva reglas de acceso estrictamente de seguridad Rikuy.
    """

    identificador: str
    cuidadoras: list[object] = field(default_factory=list)

    def agregar_cuidadora(self, cuidadora: object) -> None:
        identificador = getattr(getattr(cuidadora, "identificador", None), "valor", None)
        if identificador is None:
            raise ValueError("Cuidadora inválida para CirculoCuidado.")
        if all(getattr(getattr(item, "identificador", None), "valor", None) != identificador for item in self.cuidadoras):
            self.cuidadoras.append(cuidadora)


def crear_capsula_iot(identificador: str, portadora_id: str, umbral_watchdog_segundos: int = UMBRAL_WATCHDOG_SEGUNDOS) -> CapsulaIoT:
    return CapsulaIoT(identificador, portadora_id, WatchdogContinuidad(identificador, umbral_watchdog_segundos))


def crear_geocerca(
    identificador: str,
    nombre: str,
    centro: CoordenadaGPS,
    radio_metros: float,
    nivel_riesgo: NivelRiesgo | str = NivelRiesgo.PRECAUCION,
) -> Geocerca:
    return Geocerca(identificador, nombre, centro, radio_metros, NivelRiesgo(nivel_riesgo))


__all__ = [
    "UMBRAL_WATCHDOG_SEGUNDOS",
    "AlertaSeguridad", "CapsulaIoT", "CirculoCuidado", "CoordenadaGPS", "DecisionCaida", "DetectorCaida",
    "EstadoAlerta", "EstadoCaida", "EstadoContinuidad", "EstadoLectura", "EvaluadorGeocercas", "Geocerca",
    "LecturaSensor", "ModoSilencioso", "MuestraAceleracion", "NivelRiesgo", "OrigenUbicacion", "PatronHaptico",
    "PoliticaDeduplicacion", "PoliticaDeteccionCaida", "ResultadoGeocerca", "Severidad", "TelemetriaBiometrica",
    "TipoAlerta", "WatchdogContinuidad", "crear_capsula_iot", "crear_geocerca", "distancia_haversine_metros",
]