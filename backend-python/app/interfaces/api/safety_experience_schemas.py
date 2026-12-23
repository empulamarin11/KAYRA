"""Contratos HTTP de safety / Rikuy y su capa anticorrupción (ACL).

Los modelos Pydantic describen el JSON que envían la cápsula ESP32 y la app. Las
funciones ``a_*`` traducen ese contrato externo al Lenguaje Ubicuo del dominio:
el dominio nunca recibe nombres del hardware ni del transporte.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal
import uuid

from pydantic import BaseModel, Field

from app.domain.communication.lenguaje import GestoAfectivo
from app.domain.safety.lenguaje import (
    CoordenadaGPS,
    Geocerca,
    LecturaSensor,
    MuestraAceleracion,
    NivelRiesgo,
    OrigenUbicacion,
    TelemetriaBiometrica,
)
from app.domain.safety.valores import RANGO_BATERIA, RANGO_FRECUENCIA_CARDIACA, RANGO_SPO2


# --------------------------------------------------------------------------- entrada
class MuestraAceleracionDTO(BaseModel):
    g: float = Field(ge=0)
    t: datetime | None = None


class TelemetriaEsp32Request(BaseModel):
    """Payload de la cápsula. Acepta el formato actual del firmware y el nuevo."""

    carrier_id: str = Field(min_length=1)
    reading_id: str | None = None
    recorded_at: datetime | None = None
    heart_rate_bpm: float | None = None
    spo2_percent: float | None = None
    spo2_validated: bool = False
    battery_percent: float | None = Field(default=None, ge=0, le=100)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    location_source: str | None = None
    location_accuracy_m: float | None = Field(default=None, ge=0)
    accel_magnitude_g: float | None = Field(default=None, ge=0)
    accel_samples: list[MuestraAceleracionDTO] = Field(default_factory=list)
    fall_confirmed: bool = False
    panic_button_pressed: bool = False


class GeocercaRequest(BaseModel):
    portadora_id: str = Field(min_length=1)
    nombre: str = Field(min_length=1, max_length=80)
    latitud: float = Field(ge=-90, le=90)
    longitud: float = Field(ge=-180, le=180)
    radio_metros: float = Field(gt=0, le=50_000)
    nivel_riesgo: Literal["segura", "precaucion", "peligrosa"] = "precaucion"


class GestoRequest(BaseModel):
    gesto: Literal["TOQUE_CALMA", "ABRAZO", "BESO"]
    remitente_id: str = Field(min_length=1)
    capsula_id: str = Field(min_length=1)


class AcuseGestoRequest(BaseModel):
    entregado: bool
    motivo: str = ""


# ------------------------------------------------------------------- ACL de entrada
def _instante(valor: datetime | None, respaldo: datetime) -> datetime:
    if valor is None:
        return respaldo
    return valor if valor.tzinfo else valor.replace(tzinfo=timezone.utc)


def _pulso(valor: float | None) -> LecturaSensor:
    if valor is None:
        return LecturaSensor.ausente()
    if valor <= 0:  # el MAX30102 reporta 0 cuando no hay contacto con la piel
        return LecturaSensor.sin_contacto()
    return LecturaSensor.valida(valor, RANGO_FRECUENCIA_CARDIACA)


def _spo2(valor: float | None, validada: bool) -> LecturaSensor:
    if valor is None:
        return LecturaSensor.ausente()
    if valor <= 0:
        return LecturaSensor.sin_contacto()
    # El firmware actual envía una SpO₂ fija: no se presenta como lectura real sin validar.
    if not validada:
        return LecturaSensor.no_validada(valor, RANGO_SPO2)
    return LecturaSensor.valida(valor, RANGO_SPO2)


def _origen(valor: str | None) -> OrigenUbicacion:
    try:
        return OrigenUbicacion(valor or OrigenUbicacion.DESCONOCIDO.value)
    except ValueError:
        return OrigenUbicacion.DESCONOCIDO


def a_telemetria_dominio(dto: TelemetriaEsp32Request, recibida_en: datetime) -> TelemetriaBiometrica:
    """Traduce el JSON del ESP32-C3 (MAX30102, MPU-6050, botón) al lenguaje Rikuy."""
    registrada_en = _instante(dto.recorded_at, recibida_en)
    muestras = tuple(MuestraAceleracion(m.g, _instante(m.t, registrada_en)) for m in dto.accel_samples)
    if not muestras and dto.accel_magnitude_g is not None:
        muestras = (MuestraAceleracion(dto.accel_magnitude_g, registrada_en),)
    coordenada = None
    if dto.latitude is not None and dto.longitude is not None:
        coordenada = CoordenadaGPS(
            dto.latitude, dto.longitude, origen=_origen(dto.location_source), precision_metros=dto.location_accuracy_m
        )
    return TelemetriaBiometrica(
        identificador_lectura=dto.reading_id or f"LEG-{uuid.uuid4().hex[:12].upper()}",
        capsula_id=dto.carrier_id,
        registrada_en=registrada_en,
        frecuencia_cardiaca=_pulso(dto.heart_rate_bpm),
        spo2=_spo2(dto.spo2_percent, dto.spo2_validated),
        bateria=LecturaSensor.ausente()
        if dto.battery_percent is None
        else LecturaSensor.valida(dto.battery_percent, RANGO_BATERIA),
        coordenada=coordenada,
        muestras_aceleracion=muestras,
        # El indicador legado "fall_detected" sólo marcaba un umbral: no se toma como confirmación.
        caida_confirmada_por_dispositivo=dto.fall_confirmed,
        boton_panico_presionado=dto.panic_button_pressed,
    )


def a_geocerca_dominio(dto: GeocercaRequest) -> Geocerca:
    return Geocerca(
        identificador=f"GEO-{uuid.uuid4().hex[:8].upper()}",
        nombre=dto.nombre,
        centro=CoordenadaGPS(dto.latitud, dto.longitud, dto.nombre, OrigenUbicacion.RESPALDO_CONFIGURADO),
        radio_metros=dto.radio_metros,
        nivel_riesgo=NivelRiesgo(dto.nivel_riesgo),
    )


def a_gesto_dominio(dto: GestoRequest) -> GestoAfectivo:
    return GestoAfectivo(dto.gesto)


# -------------------------------------------------------------------------- salida
def lectura_a_json(lectura: LecturaSensor) -> dict:
    return {"valor": lectura.valor, "estado": lectura.estado.value}


def coordenada_a_json(coordenada: CoordenadaGPS | None) -> dict | None:
    if coordenada is None:
        return None
    return {
        "latitud": coordenada.latitud,
        "longitud": coordenada.longitud,
        "etiqueta": coordenada.etiqueta,
        "origen": coordenada.origen.value,
        "es_respaldo": coordenada.es_respaldo,
    }


def geocerca_a_json(geocerca: Geocerca) -> dict:
    return {
        "id": geocerca.identificador,
        "nombre": geocerca.nombre,
        "centro": coordenada_a_json(geocerca.centro),
        "radio_metros": geocerca.radio_metros,
        "nivel_riesgo": geocerca.nivel_riesgo.value,
    }