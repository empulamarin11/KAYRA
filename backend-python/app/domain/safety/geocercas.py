"""Geocercas y evaluación de riesgo por ubicación (servicio puro)."""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum
import math
from typing import Iterable

from .valores import CoordenadaGPS

RADIO_TIERRA_METROS = 6_371_000.0


def distancia_haversine_metros(a: CoordenadaGPS, b: CoordenadaGPS) -> float:
    """Distancia de gran círculo entre dos coordenadas, en metros."""
    lat1, lon1 = math.radians(a.latitud), math.radians(a.longitud)
    lat2, lon2 = math.radians(b.latitud), math.radians(b.longitud)
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * RADIO_TIERRA_METROS * math.asin(min(1.0, math.sqrt(h)))


class NivelRiesgo(str, Enum):
    SEGURA = "segura"
    PRECAUCION = "precaucion"
    PELIGROSA = "peligrosa"


_PRIORIDAD = {NivelRiesgo.PELIGROSA: 3, NivelRiesgo.PRECAUCION: 2, NivelRiesgo.SEGURA: 1}


@dataclass(frozen=True)
class Geocerca:
    identificador: str
    nombre: str
    centro: CoordenadaGPS
    radio_metros: float
    nivel_riesgo: NivelRiesgo = NivelRiesgo.PRECAUCION

    def __post_init__(self) -> None:
        if not self.identificador or not self.nombre:
            raise ValueError("Geocerca requiere identificador y nombre.")
        if self.radio_metros <= 0:
            raise ValueError("Geocerca requiere radio positivo.")
        object.__setattr__(self, "nivel_riesgo", NivelRiesgo(self.nivel_riesgo))

    def contiene(self, coordenada: CoordenadaGPS) -> bool:
        return distancia_haversine_metros(self.centro, coordenada) <= self.radio_metros


@dataclass(frozen=True)
class ResultadoGeocerca:
    nivel: NivelRiesgo
    geocerca: Geocerca | None

    @property
    def dentro_de_zona(self) -> bool:
        return self.geocerca is not None


class EvaluadorGeocercas:
    """Elige la geocerca de mayor riesgo que contiene la coordenada.

    Fuera de toda zona conocida el resultado es PRECAUCION sin geocerca
    ("sector en tránsito"), igual que el comportamiento previo de la app.
    """

    @staticmethod
    def evaluar(coordenada: CoordenadaGPS, geocercas: Iterable[Geocerca]) -> ResultadoGeocerca:
        coincidentes = [g for g in geocercas if g.contiene(coordenada)]
        if not coincidentes:
            return ResultadoGeocerca(NivelRiesgo.PRECAUCION, None)
        elegida = max(coincidentes, key=lambda g: _PRIORIDAD[g.nivel_riesgo])
        return ResultadoGeocerca(elegida.nivel_riesgo, elegida)