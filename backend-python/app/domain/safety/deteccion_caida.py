"""Decisión de caída con ventana temporal (servicio puro y comprobable).

Una caída no se decide por una magnitud instantánea. El algoritmo es:

1. **Impacto:** una muestra con magnitud >= ``umbral_impacto_g``.
2. **Observación:** tras el impacto se espera ``ventana_observacion``.
3. **Inmovilidad:** si durante esa ventana todas las muestras quedan cerca de 1 g
   (reposo, ``|m - 1| <= tolerancia_reposo_g``), la caída se CONFIRMA.
   Si hay movimiento sostenido, se DESCARTA (p. ej. la pulsera golpeó una mesa).
4. Si la ventana aún no termina, el estado es PENDIENTE.
5. Si terminó sin muestras suficientes, el estado es DATOS_INSUFICIENTES.

Los parámetros son una política explícita para poder ajustarlos con datos reales.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from enum import Enum
from typing import Sequence

from .valores import MuestraAceleracion, exigir_instante_con_zona


class EstadoCaida(str, Enum):
    SIN_EVENTO = "sin_evento"
    PENDIENTE = "pendiente"
    CONFIRMADA = "confirmada"
    DESCARTADA = "descartada"
    DATOS_INSUFICIENTES = "datos_insuficientes"


@dataclass(frozen=True)
class PoliticaDeteccionCaida:
    umbral_impacto_g: float = 2.6
    ventana_observacion: timedelta = timedelta(seconds=3)
    tolerancia_reposo_g: float = 0.35
    muestras_minimas_reposo: int = 3

    def __post_init__(self) -> None:
        if self.umbral_impacto_g <= 1:
            raise ValueError("El umbral de impacto debe superar 1 g.")
        if self.ventana_observacion <= timedelta(0):
            raise ValueError("La ventana de observación debe ser positiva.")
        if self.tolerancia_reposo_g <= 0 or self.muestras_minimas_reposo < 1:
            raise ValueError("Parámetros de reposo inválidos.")


@dataclass(frozen=True)
class DecisionCaida:
    estado: EstadoCaida
    instante_impacto: datetime | None = None
    pico_g: float | None = None


class DetectorCaida:
    def __init__(self, politica: PoliticaDeteccionCaida | None = None) -> None:
        self.politica = politica or PoliticaDeteccionCaida()

    def evaluar(self, muestras: Sequence[MuestraAceleracion], ahora: datetime) -> DecisionCaida:
        exigir_instante_con_zona(ahora, "ahora")
        p = self.politica
        ordenadas = sorted(muestras, key=lambda m: m.instante)
        impacto = next((m for m in ordenadas if m.magnitud_g >= p.umbral_impacto_g), None)
        if impacto is None:
            return DecisionCaida(EstadoCaida.SIN_EVENTO)

        fin_ventana = impacto.instante + p.ventana_observacion
        posteriores = [m for m in ordenadas if impacto.instante < m.instante <= fin_ventana]
        pico = max(m.magnitud_g for m in ordenadas if impacto.instante <= m.instante <= fin_ventana)

        en_reposo = [m for m in posteriores if abs(m.magnitud_g - 1.0) <= p.tolerancia_reposo_g]
        hubo_movimiento = any(
            abs(m.magnitud_g - 1.0) > p.tolerancia_reposo_g and m.magnitud_g < p.umbral_impacto_g
            for m in posteriores
        )

        if hubo_movimiento:
            return DecisionCaida(EstadoCaida.DESCARTADA, impacto.instante, pico)
        if ahora < fin_ventana:
            return DecisionCaida(EstadoCaida.PENDIENTE, impacto.instante, pico)
        if len(en_reposo) >= p.muestras_minimas_reposo:
            return DecisionCaida(EstadoCaida.CONFIRMADA, impacto.instante, pico)
        # Ventana cumplida sin muestras suficientes: no se confirma con datos incompletos;
        # la aplicación decide si pide confirmación manual a la Portadora.
        return DecisionCaida(EstadoCaida.DATOS_INSUFICIENTES, impacto.instante, pico)