"""Raíz del agregado CapsulaIoT (contexto safety / Rikuy).

La cápsula concentra las invariantes de seguridad de una Portadora: latidos de
continuidad, alertas abiertas y su deduplicación, y la idempotencia de lecturas.
Las operaciones registran eventos de dominio que la aplicación extrae después.
"""
from __future__ import annotations

from collections import deque
from dataclasses import replace
from datetime import datetime, timedelta
from typing import Callable, Iterable
import uuid

from .alertas import (
    SEVERIDAD_POR_TIPO,
    AlertaSeguridad,
    EstadoAlerta,
    PoliticaDeduplicacion,
    TipoAlerta,
    clave_deduplicacion,
)
from .deteccion_caida import DetectorCaida, EstadoCaida
from .eventos import (
    AlertaCaidaCancelada,
    AlertaCaidaDetectada,
    AlertaGeocercaActivada,
    BotonPanicoActivado,
    EventoSafety,
    GestoHapticoSolicitado,
    TelemetriaRecibida,
    WatchdogExpirado,
    WatchdogRestaurado,
)
from .geocercas import EvaluadorGeocercas, Geocerca, NivelRiesgo, ResultadoGeocerca
from .valores import CoordenadaGPS, EstadoLectura, PatronHaptico, TelemetriaBiometrica, exigir_instante_con_zona
from .watchdog import Transicion, WatchdogContinuidad

LECTURAS_RECORDADAS = 50


def _generar_id() -> str:
    return uuid.uuid4().hex[:12].upper()


VIGENCIA_COMBINADA = timedelta(minutes=2)
_SIN_DATO = (EstadoLectura.AUSENTE, EstadoLectura.SIN_CONTACTO)


def combinar_con_previa(previa: TelemetriaBiometrica | None, nueva: TelemetriaBiometrica) -> TelemetriaBiometrica:
    """Completa una lectura con lo que la anterior sí traía, si es reciente (≤ 2 min).

    - Una ubicación real (GPS del celular o módulo GPS) no se reemplaza por una de respaldo o por ninguna.
    - Pulso, SpO₂ y batería de la pulsera no se borran porque el celular envió sólo su posición.
    """
    if previa is None or nueva.registrada_en < previa.registrada_en:
        return nueva
    if nueva.registrada_en - previa.registrada_en > VIGENCIA_COMBINADA:
        return nueva
    cambios: dict = {}
    sin_posicion_real = nueva.coordenada is None or nueva.coordenada.es_respaldo
    if sin_posicion_real and previa.coordenada is not None and not previa.coordenada.es_respaldo:
        cambios["coordenada"] = previa.coordenada
    for campo in ("frecuencia_cardiaca", "spo2", "bateria"):
        if getattr(nueva, campo).estado in _SIN_DATO and getattr(previa, campo).estado not in _SIN_DATO:
            cambios[campo] = getattr(previa, campo)
    return replace(nueva, **cambios) if cambios else nueva


class CapsulaIoT:
    def __init__(
        self,
        identificador: str,
        portadora_id: str,
        watchdog: WatchdogContinuidad | None = None,
        alertas: Iterable[AlertaSeguridad] = (),
        ultima_telemetria: TelemetriaBiometrica | None = None,
        politica_deduplicacion: PoliticaDeduplicacion | None = None,
        generar_id: Callable[[], str] = _generar_id,
    ) -> None:
        if not identificador or not portadora_id:
            raise ValueError("CapsulaIoT requiere identidad y Portadora.")
        self.identificador = identificador
        self.portadora_id = portadora_id
        self.watchdog = watchdog or WatchdogContinuidad(capsula_id=identificador)
        if self.watchdog.capsula_id != identificador:
            raise ValueError("El WatchdogContinuidad pertenece a otra cápsula.")
        self.alertas: list[AlertaSeguridad] = list(alertas)
        self.ultima_telemetria = ultima_telemetria
        self._politica = politica_deduplicacion or PoliticaDeduplicacion()
        self._generar_id = generar_id
        self._lecturas_procesadas: deque[str] = deque(maxlen=LECTURAS_RECORDADAS)
        self._eventos: list[EventoSafety] = []

    # ------------------------------------------------------------------ eventos
    def extraer_eventos(self) -> tuple[EventoSafety, ...]:
        eventos, self._eventos = tuple(self._eventos), []
        return eventos

    @property
    def alertas_abiertas(self) -> list[AlertaSeguridad]:
        return [a for a in self.alertas if a.esta_abierta]

    # ------------------------------------------------------------ telemetría
    def recibir_telemetria(
        self,
        telemetria: TelemetriaBiometrica,
        geocercas: Iterable[Geocerca],
        ahora: datetime,
        detector_caida: DetectorCaida | None = None,
    ) -> bool:
        """Procesa una lectura. Devuelve False si es un reenvío ya procesado."""
        exigir_instante_con_zona(ahora, "ahora")
        if telemetria.capsula_id != self.identificador:
            raise ValueError("La telemetría pertenece a otra cápsula.")
        if telemetria.identificador_lectura in self._lecturas_procesadas:
            return False
        self._lecturas_procesadas.append(telemetria.identificador_lectura)

        coordenada = telemetria.coordenada
        # La pulsera (pulso, batería) y el GPS del celular llegan por separado: se combinan.
        combinada = combinar_con_previa(self.ultima_telemetria, telemetria)
        if self.watchdog.registrar_latido(telemetria.registrada_en, combinada.coordenada) is Transicion.RESTAURADO:
            self._restaurar_continuidad(ahora)
        if self.ultima_telemetria is None or telemetria.registrada_en >= self.ultima_telemetria.registrada_en:
            self.ultima_telemetria = combinada

        resultado = self._evaluar_geocercas(coordenada, geocercas, ahora)
        self._evaluar_caida(telemetria, ahora, detector_caida or DetectorCaida())
        if telemetria.boton_panico_presionado:
            alerta = self._abrir_alerta(TipoAlerta.BOTON_PANICO, ahora, coordenada)
            if alerta:
                self._registrar(BotonPanicoActivado, ahora, alerta_id=alerta.identificador)

        self._registrar(
            TelemetriaRecibida,
            ahora,
            identificador_lectura=telemetria.identificador_lectura,
            nivel_riesgo_geocerca=resultado.nivel.value,
        )
        return True

    def _evaluar_geocercas(
        self, coordenada: CoordenadaGPS | None, geocercas: Iterable[Geocerca], ahora: datetime
    ) -> ResultadoGeocerca:
        # Una coordenada de respaldo no prueba dónde está la Portadora: no dispara geocercas.
        if coordenada is None or coordenada.es_respaldo:
            return ResultadoGeocerca(NivelRiesgo.PRECAUCION, None)
        resultado = EvaluadorGeocercas.evaluar(coordenada, geocercas)
        if resultado.nivel is NivelRiesgo.PELIGROSA and resultado.geocerca is not None:
            zona = resultado.geocerca
            alerta = self._abrir_alerta(TipoAlerta.GEOCERCA, ahora, coordenada, detalle=zona.identificador)
            if alerta:
                self._registrar(
                    AlertaGeocercaActivada,
                    ahora,
                    alerta_id=alerta.identificador,
                    geocerca_id=zona.identificador,
                    nombre_geocerca=zona.nombre,
                )
        return resultado

    def _evaluar_caida(self, telemetria: TelemetriaBiometrica, ahora: datetime, detector: DetectorCaida) -> None:
        decision = detector.evaluar(telemetria.muestras_aceleracion, ahora)
        if decision.estado is not EstadoCaida.CONFIRMADA and not telemetria.caida_confirmada_por_dispositivo:
            return
        alerta = self._abrir_alerta(TipoAlerta.CAIDA, ahora, telemetria.coordenada)
        if alerta:
            self._registrar(AlertaCaidaDetectada, ahora, alerta_id=alerta.identificador, pico_g=decision.pico_g)

    # -------------------------------------------------------------- watchdog
    def evaluar_continuidad(self, ahora: datetime) -> bool:
        """Llamado periódicamente por un worker. Devuelve True si el watchdog expiró ahora."""
        if self.watchdog.evaluar(ahora) is not Transicion.EXPIRO:
            return False
        alerta = self._abrir_alerta(TipoAlerta.WATCHDOG, ahora, self.watchdog.ultima_coordenada_conocida)
        ultimo = self.watchdog.ultimo_latido_en
        self._registrar(
            WatchdogExpirado,
            ahora,
            alerta_id=alerta.identificador if alerta else "",
            segundos_sin_latido=self.watchdog.segundos_sin_latido(ahora) or 0,
            ultimo_latido_en=ultimo.isoformat() if ultimo else None,
        )
        return True

    def _restaurar_continuidad(self, ahora: datetime) -> None:
        for alerta in self.alertas_abiertas:
            if alerta.tipo is TipoAlerta.WATCHDOG:
                alerta.cerrar()
        self._registrar(WatchdogRestaurado, ahora, segundos_sin_latido=0)

    def cancelar_caida(self, ahora: datetime) -> str | None:
        """La Portadora confirmó "Estoy bien": cierra la alerta de caída abierta más reciente.
        Devuelve su identificador, o None si no había ninguna abierta (no inventa eventos)."""
        exigir_instante_con_zona(ahora, "ahora")
        abiertas = [a for a in self.alertas if a.tipo is TipoAlerta.CAIDA and a.estado is not EstadoAlerta.CERRADA]
        if not abiertas:
            return None
        alerta = max(abiertas, key=lambda a: a.creada_en)
        alerta.cerrar()
        self._registrar(AlertaCaidaCancelada, ahora, alerta_id=alerta.identificador)
        return alerta.identificador

    # ---------------------------------------------------------------- háptica
    def solicitar_gesto_haptico(self, patron: PatronHaptico, solicitado_por: str, ahora: datetime) -> str:
        """Solicita un patrón de vibración. No afirma que vibró: eso lo confirma el acuse."""
        exigir_instante_con_zona(ahora, "ahora")
        solicitud_id = self._generar_id()
        self._registrar(
            GestoHapticoSolicitado,
            ahora,
            solicitud_id=solicitud_id,
            patron=patron.nombre,
            pulsos=patron.pulsos,
            encendido_ms=patron.encendido_ms,
            apagado_ms=patron.apagado_ms,
            solicitado_por=solicitado_por,
        )
        return solicitud_id

    # --------------------------------------------------------------- auxiliares
    def _abrir_alerta(
        self, tipo: TipoAlerta, ahora: datetime, coordenada: CoordenadaGPS | None, detalle: str = ""
    ) -> AlertaSeguridad | None:
        clave = clave_deduplicacion(tipo, self.identificador, detalle)
        if self._politica.es_duplicada(clave, tipo, ahora, self.alertas):
            return None
        if tipo is TipoAlerta.WATCHDOG and any(
            a.clave_deduplicacion == clave and a.estado is not EstadoAlerta.CERRADA for a in self.alertas
        ):
            return None
        alerta = AlertaSeguridad(
            identificador=self._generar_id(),
            capsula_id=self.identificador,
            portadora_id=self.portadora_id,
            tipo=tipo,
            clave_deduplicacion=clave,
            creada_en=ahora,
            coordenada=coordenada,
            severidad=SEVERIDAD_POR_TIPO[tipo],
        )
        self.alertas.append(alerta)
        return alerta

    def _registrar(self, clase_evento: type[EventoSafety], ahora: datetime, **datos) -> None:
        self._eventos.append(
            clase_evento(capsula_id=self.identificador, portadora_id=self.portadora_id, ocurrido_en=ahora, **datos)
        )