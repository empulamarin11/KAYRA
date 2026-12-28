"""Contrato HTTP de ``/safety/geofences``. Cada geocerca usa el mismo JSON que ``/rikuy``."""
from __future__ import annotations

from typing import Annotated, Literal
import uuid

from pydantic import BaseModel, Field, StringConstraints

from app.domain.safety.geocercas import Geocerca, NivelRiesgo
from app.domain.safety.valores import CoordenadaGPS, OrigenUbicacion

MAXIMO_GEOCERCAS = 20


class GeocercaConfigurada(BaseModel):
    id: str | None = Field(default=None, max_length=32, description="Se omite al crear una geocerca nueva.")
    nombre: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    latitud: float = Field(ge=-90, le=90)
    longitud: float = Field(ge=-180, le=180)
    radio_metros: float = Field(ge=50, le=10_000)
    nivel_riesgo: Literal["segura", "precaucion", "peligrosa"] = "segura"

    def a_dominio(self) -> Geocerca:
        return Geocerca(
            identificador=self.id or f"GEO-{uuid.uuid4().hex[:8].upper()}",
            nombre=self.nombre,
            centro=CoordenadaGPS(self.latitud, self.longitud, self.nombre, OrigenUbicacion.RESPALDO_CONFIGURADO),
            radio_metros=self.radio_metros,
            nivel_riesgo=NivelRiesgo(self.nivel_riesgo),
        )


class ConfiguracionGeocercasRequest(BaseModel):
    geocercas: list[GeocercaConfigurada] = Field(max_length=MAXIMO_GEOCERCAS)
