"""Pruebas de Integrante 2: dominio safety / Rikuy y gestos hápticos (sin red, BD ni FastAPI)."""
from __future__ import annotations

import ast
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

from app.domain.safety.lenguaje import (
    CapsulaIoT,
    CoordenadaGPS,
    DetectorCaida,
    EstadoCaida,
    EstadoContinuidad,
    EstadoLectura,
    Geocerca,
    LecturaSensor,
    MuestraAceleracion,
    NivelRiesgo,
    OrigenUbicacion,
    PatronHaptico,
    TelemetriaBiometrica,
    TipoAlerta,
    WatchdogContinuidad,
    distancia_haversine_metros,
)
from app.domain.safety.valores import RANGO_BATERIA, RANGO_FRECUENCIA_CARDIACA, RANGO_SPO2
from app.domain.communication.gestos_hapticos import (
    PATRONES_POR_GESTO,
    EnvioGestoHaptico,
    EstadoEnvioGesto,
    PatronVibracion,
)
from app.domain.communication.lenguaje import GestoAfectivo

T0 = datetime(2026, 12, 20, 12, 0, tzinfo=timezone.utc)
CAROLINA = CoordenadaGPS(-0.1807, -78.4678, "Parque La Carolina", OrigenUbicacion.MODULO_GPS)
ZONA_PELIGROSA = Geocerca("GEO-1", "Sector de riesgo", CAROLINA, 200, NivelRiesgo.PELIGROSA)


def segundos(n: float) -> timedelta:
    return timedelta(seconds=n)


def telemetria(id_lectura: str = "L-1", instante: datetime = T0, **extra) -> TelemetriaBiometrica:
    datos = dict(
        identificador_lectura=id_lectura,
        capsula_id="RKY-7429",
        registrada_en=instante,
        frecuencia_cardiaca=LecturaSensor.valida(80, RANGO_FRECUENCIA_CARDIACA),
        spo2=LecturaSensor.no_validada(98, RANGO_SPO2),
        bateria=LecturaSensor.valida(90, RANGO_BATERIA),
        coordenada=CoordenadaGPS(-0.2100, -78.4900, "Lejos", OrigenUbicacion.MODULO_GPS),
    )
    datos.update(extra)
    return TelemetriaBiometrica(**datos)


def tipos(eventos) -> list[str]:
    return [e.tipo for e in eventos]


# ----------------------------------------------------------------- rangos y calidad
class TestRangosYCalidad:
    def test_coordenada_fuera_de_rango(self):
        with pytest.raises(ValueError):
            CoordenadaGPS(91, 0)
        with pytest.raises(ValueError):
            CoordenadaGPS(0, -181)

    @pytest.mark.parametrize("valor", [29, 221])
    def test_pulso_fuera_de_rango_fisiologico(self, valor):
        with pytest.raises(ValueError):
            LecturaSensor.valida(valor, RANGO_FRECUENCIA_CARDIACA)

    def test_estados_de_lectura_distinguibles(self):
        assert LecturaSensor.ausente().valor is None
        assert LecturaSensor.sin_contacto().estado is EstadoLectura.SIN_CONTACTO
        previa = LecturaSensor.ultimo_conocido(77, T0)
        assert previa.estado is EstadoLectura.ULTIMO_CONOCIDO and not previa.es_confiable
        assert not LecturaSensor.no_validada(98, RANGO_SPO2).es_confiable

    def test_ausente_no_admite_valor_y_ultimo_conocido_exige_instante(self):
        with pytest.raises(ValueError):
            LecturaSensor(EstadoLectura.AUSENTE, 80)
        with pytest.raises(ValueError):
            LecturaSensor(EstadoLectura.ULTIMO_CONOCIDO, 80)

    def test_instantes_sin_zona_se_rechazan(self):
        with pytest.raises(ValueError):
            telemetria(instante=datetime(2026, 12, 20, 12, 0))

    def test_patron_haptico_valida_limites(self):
        with pytest.raises(ValueError):
            PatronHaptico("x", pulsos=0, encendido_ms=100)
        with pytest.raises(ValueError):
            PatronHaptico("x", pulsos=2, encendido_ms=5000)


# --------------------------------------------------------------------- Haversine
class TestHaversine:
    def test_misma_coordenada_es_cero(self):
        assert distancia_haversine_metros(CAROLINA, CAROLINA) == 0

    def test_un_grado_de_latitud_mide_unos_111_km(self):
        a, b = CoordenadaGPS(0, -78.5), CoordenadaGPS(1, -78.5)
        assert distancia_haversine_metros(a, b) == pytest.approx(111_195, rel=1e-3)

    def test_geocerca_contiene_por_radio(self):
        cerca = CoordenadaGPS(-0.1810, -78.4680)
        lejos = CoordenadaGPS(-0.2100, -78.4900)
        assert ZONA_PELIGROSA.contiene(cerca)
        assert not ZONA_PELIGROSA.contiene(lejos)


# ---------------------------------------------------------------- detección de caída
class TestDeteccionCaida:
    detector = DetectorCaida()

    def muestras(self, *valores_por_segundo):
        return [MuestraAceleracion(g, T0 + segundos(i)) for i, g in enumerate(valores_por_segundo)]

    def test_sin_impacto(self):
        assert self.detector.evaluar(self.muestras(1.0, 1.1, 0.9), T0 + segundos(5)).estado is EstadoCaida.SIN_EVENTO

    def test_impacto_seguido_de_reposo_confirma(self):
        decision = self.detector.evaluar(self.muestras(3.2, 1.0, 1.05, 0.98), T0 + segundos(4))
        assert decision.estado is EstadoCaida.CONFIRMADA and decision.pico_g == 3.2

    def test_impacto_con_movimiento_posterior_se_descarta(self):
        assert self.detector.evaluar(self.muestras(3.0, 1.8, 1.0, 1.0), T0 + segundos(4)).estado is EstadoCaida.DESCARTADA

    def test_ventana_abierta_queda_pendiente(self):
        assert self.detector.evaluar(self.muestras(3.0, 1.0), T0 + segundos(1)).estado is EstadoCaida.PENDIENTE

    def test_un_pico_aislado_no_confirma(self):
        decision = self.detector.evaluar(self.muestras(3.0), T0 + segundos(10))
        assert decision.estado is EstadoCaida.DATOS_INSUFICIENTES


# --------------------------------------------------------------------- watchdog
class TestWatchdog:
    def test_transiciones_completas(self):
        w = WatchdogContinuidad("RKY-7429", umbral_segundos=60)
        assert w.estado is EstadoContinuidad.SIN_LATIDOS
        w.registrar_latido(T0)
        assert w.estado is EstadoContinuidad.EN_LINEA
        w.evaluar(T0 + segundos(60))
        assert w.estado is EstadoContinuidad.EN_LINEA  # el umbral se debe *superar*
        w.evaluar(T0 + segundos(61))
        assert w.estado is EstadoContinuidad.EXPIRADO
        w.registrar_latido(T0 + segundos(70))
        assert w.estado is EstadoContinuidad.EN_LINEA

    def test_sin_latidos_nunca_expira(self):
        w = WatchdogContinuidad("RKY-7429")
        w.evaluar(T0 + timedelta(hours=1))
        assert w.estado is EstadoContinuidad.SIN_LATIDOS

    def test_latido_desordenado_se_ignora(self):
        w = WatchdogContinuidad("RKY-7429")
        w.registrar_latido(T0 + segundos(30))
        w.registrar_latido(T0)
        assert w.ultimo_latido_en == T0 + segundos(30)


# ----------------------------------------------------------------- agregado CapsulaIoT
class TestCapsulaIoT:
    def nueva(self) -> CapsulaIoT:
        return CapsulaIoT("RKY-7429", "RKY-7429")

    def test_expiracion_automatica_genera_una_sola_alerta_y_se_restaura(self):
        capsula = self.nueva()
        capsula.recibir_telemetria(telemetria("L-1", T0), [], T0)
        capsula.extraer_eventos()

        assert capsula.evaluar_continuidad(T0 + segundos(61)) is True
        assert capsula.evaluar_continuidad(T0 + segundos(90)) is False
        assert capsula.evaluar_continuidad(T0 + segundos(300)) is False
        eventos = capsula.extraer_eventos()
        assert tipos(eventos) == ["WatchdogExpirado"]
        assert [a.tipo for a in capsula.alertas_abiertas] == [TipoAlerta.WATCHDOG]

        capsula.recibir_telemetria(telemetria("L-2", T0 + segundos(310)), [], T0 + segundos(310))
        assert "WatchdogRestaurado" in tipos(capsula.extraer_eventos())
        assert capsula.alertas_abiertas == []
        assert capsula.watchdog.estado is EstadoContinuidad.EN_LINEA

    def test_boton_panico_se_deduplica_dentro_de_la_ventana(self):
        capsula = self.nueva()
        capsula.recibir_telemetria(telemetria("L-1", T0, boton_panico_presionado=True), [], T0)
        capsula.recibir_telemetria(telemetria("L-2", T0 + segundos(5), boton_panico_presionado=True), [], T0 + segundos(5))
        capsula.recibir_telemetria(telemetria("L-3", T0 + segundos(40), boton_panico_presionado=True), [], T0 + segundos(40))
        assert tipos(capsula.extraer_eventos()).count("BotonPanicoActivado") == 2

    def test_geocerca_peligrosa_alerta_una_vez(self):
        capsula = self.nueva()
        dentro = CoordenadaGPS(-0.1810, -78.4680, origen=OrigenUbicacion.MODULO_GPS)
        for i in range(3):
            capsula.recibir_telemetria(telemetria(f"L-{i}", T0 + segundos(i * 15), coordenada=dentro), [ZONA_PELIGROSA], T0 + segundos(i * 15))
        assert tipos(capsula.extraer_eventos()).count("AlertaGeocercaActivada") == 1

    def test_coordenada_de_respaldo_no_dispara_geocerca(self):
        capsula = self.nueva()
        respaldo = CoordenadaGPS(-0.1807, -78.4678, origen=OrigenUbicacion.RESPALDO_CONFIGURADO)
        capsula.recibir_telemetria(telemetria(coordenada=respaldo), [ZONA_PELIGROSA], T0)
        assert "AlertaGeocercaActivada" not in tipos(capsula.extraer_eventos())

    def test_caida_confirmada_por_ventana_y_deduplicada(self):
        capsula = self.nueva()
        muestras = tuple(MuestraAceleracion(g, T0 + segundos(i)) for i, g in enumerate((3.1, 1.0, 1.0, 1.02)))
        lectura = telemetria("L-1", T0, muestras_aceleracion=muestras)
        capsula.recibir_telemetria(lectura, [], T0 + segundos(4))
        capsula.recibir_telemetria(telemetria("L-2", T0 + segundos(10), caida_confirmada_por_dispositivo=True), [], T0 + segundos(10))
        assert tipos(capsula.extraer_eventos()).count("AlertaCaidaDetectada") == 1

    def test_impacto_aislado_no_es_caida(self):
        capsula = self.nueva()
        lectura = telemetria(muestras_aceleracion=(MuestraAceleracion(3.0, T0),))
        capsula.recibir_telemetria(lectura, [], T0)
        assert "AlertaCaidaDetectada" not in tipos(capsula.extraer_eventos())

    def test_reenvio_de_la_misma_lectura_es_idempotente(self):
        capsula = self.nueva()
        assert capsula.recibir_telemetria(telemetria("L-1", boton_panico_presionado=True), [], T0) is True
        assert capsula.recibir_telemetria(telemetria("L-1", boton_panico_presionado=True), [], T0) is False
        assert tipos(capsula.extraer_eventos()).count("TelemetriaRecibida") == 1

    def test_telemetria_de_otra_capsula_se_rechaza(self):
        with pytest.raises(ValueError):
            self.nueva().recibir_telemetria(telemetria(capsula_id="RKY-0000"), [], T0)

    def test_gesto_haptico_sólo_se_solicita(self):
        capsula = self.nueva()
        solicitud = capsula.solicitar_gesto_haptico(PatronHaptico("toque", 2, 220, 160), "FAM-3018", T0)
        (evento,) = capsula.extraer_eventos()
        assert evento.tipo == "GestoHapticoSolicitado" and evento.solicitud_id == solicitud
        assert evento.version == 1 and evento.carga()["ocurrido_en"] == T0.isoformat()


# ------------------------------------------------------------- gestos hápticos
class TestGestosHapticos:
    def envio(self, gesto=GestoAfectivo.ABRAZO) -> EnvioGestoHaptico:
        return EnvioGestoHaptico("G-1", gesto, "FAM-3018", "RKY-7429", T0)

    def test_toque_abrazo_y_beso_vibran_distinto(self):
        patrones = set(PATRONES_POR_GESTO.values())
        assert len(patrones) == len(GestoAfectivo) == 3

    def test_patron_fuera_de_rango(self):
        with pytest.raises(ValueError):
            PatronVibracion(pulsos=11, encendido_ms=100, apagado_ms=0)

    def test_se_entrega_solo_con_acuse(self):
        envio = self.envio()
        assert envio.estado is EstadoEnvioGesto.SOLICITADO
        envio.confirmar_entrega(T0 + segundos(2))
        assert envio.estado is EstadoEnvioGesto.ENTREGADO
        with pytest.raises(ValueError):
            envio.marcar_fallo("tarde")

    def test_sin_acuse_a_tiempo_no_se_da_por_vibrado(self):
        envio = self.envio(GestoAfectivo.BESO)
        assert envio.evaluar_tiempo_acuse(T0 + segundos(10)) is False
        assert envio.evaluar_tiempo_acuse(T0 + segundos(16)) is True
        assert envio.estado is EstadoEnvioGesto.SIN_ACUSE

    def test_no_se_envia_a_si_mismo(self):
        with pytest.raises(ValueError):
            EnvioGestoHaptico("G-2", "TOQUE_CALMA", "RKY-7429", "RKY-7429", T0)


# ---------------------------------------------------------- frontera de dependencias
PROHIBIDOS = {"fastapi", "sqlalchemy", "pydantic", "numpy", "websockets", "starlette", "httpx", "app.infrastructure", "app.interfaces"}


def test_dominio_safety_y_gestos_no_importan_infraestructura():
    dominio = Path(__file__).resolve().parents[1] / "app" / "domain"
    archivos = [*(dominio / "safety").glob("*.py"), dominio / "communication" / "gestos_hapticos.py"]
    infracciones = []
    for archivo in archivos:
        for nodo in ast.walk(ast.parse(archivo.read_text(encoding="utf-8"))):
            modulos = []
            if isinstance(nodo, ast.Import):
                modulos = [a.name for a in nodo.names]
            elif isinstance(nodo, ast.ImportFrom) and nodo.module:
                modulos = [nodo.module]
            infracciones += [f"{archivo.name}: {m}" for m in modulos if any(m == p or m.startswith(p + ".") for p in PROHIBIDOS)]
    assert infracciones == []
    
    

# ================================================================ backend HTTP + SQLite
import asyncio

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.application.use_cases.safety_experience_use_cases import RelojPort
from app.infrastructure.persistence.database import Base
from app.infrastructure.persistence.safety_experience_models import EventoOutboxModel
from app.interfaces.api import safety_experience_router as modulo_router


class RelojFijo(RelojPort):
    def __init__(self, instante: datetime) -> None:
        self.instante = instante

    def ahora(self) -> datetime:
        return self.instante

    def avanzar(self, n: float) -> None:
        self.instante += segundos(n)


class PublicadorEnMemoria:
    def __init__(self) -> None:
        self.tipos: list[str] = []
        self.eventos: list = []

    async def publicar(self, eventos) -> None:
        self.tipos.extend(e.tipo for e in eventos)
        self.eventos.extend(eventos)

    def ultimo(self, tipo: str):
        return next(e for e in reversed(self.eventos) if e.tipo == tipo)


@pytest.fixture
def api(tmp_path, monkeypatch):
    """Compone sólo el router /rikuy con una base SQLite temporal (sin main.py ni kayra.db)."""
    motor = create_async_engine(f"sqlite+aiosqlite:///{tmp_path / 'rikuy.db'}", poolclass=NullPool)
    fabrica = async_sessionmaker(motor, expire_on_commit=False)

    async def crear_tablas():
        async with motor.begin() as conexion:
            await conexion.run_sync(Base.metadata.create_all)

    asyncio.run(crear_tablas())

    async def sesion_prueba():
        async with fabrica() as sesion:
            yield sesion

    reloj = RelojFijo(T0)
    publicador = PublicadorEnMemoria()
    monkeypatch.setattr(modulo_router, "reloj_safety", reloj)
    # Vínculos de cuentas y códigos KRY-… también se leen de la base temporal.
    monkeypatch.setattr(modulo_router, "AsyncSessionLocal", fabrica)
    aplicacion = FastAPI()
    aplicacion.include_router(modulo_router.router)
    aplicacion.dependency_overrides[modulo_router.obtener_sesion_safety] = sesion_prueba
    aplicacion.dependency_overrides[modulo_router.obtener_publicador] = lambda: publicador

    async def contar_outbox() -> int:
        async with fabrica() as sesion:
            return await sesion.scalar(select(func.count()).select_from(EventoOutboxModel))

    cliente = TestClient(aplicacion)
    cliente.reloj, cliente.publicador = reloj, publicador
    cliente.contar_outbox = lambda: asyncio.run(contar_outbox())
    return cliente


PAYLOAD_FIRMWARE = {
    "carrier_id": "RKY-7429", "heart_rate_bpm": 78, "spo2_percent": 98.2, "accel_magnitude_g": 1.0,
    "battery_percent": 80, "latitude": -0.1807, "longitude": -78.4678,
}


class TestBackendRikuy:
    def test_payload_actual_del_firmware_se_acepta_y_marca_calidad(self, api):
        respuesta = api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "R-1"})
        assert respuesta.status_code == 200
        cuerpo = respuesta.json()
        assert cuerpo["procesada"] is True and cuerpo["eventos"] == ["TelemetriaRecibida"]
        sensores = cuerpo["capsula"]["sensores"]
        assert sensores["spo2"]["estado"] == "no_validada"
        assert sensores["coordenada"]["es_respaldo"] is True
        assert cuerpo["capsula"]["continuidad"]["estado"] == "en_linea"

    def test_reenvio_de_lectura_es_idempotente(self, api):
        api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "R-1", "panic_button_pressed": True})
        segunda = api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "R-1", "panic_button_pressed": True})
        assert segunda.json()["procesada"] is False
        assert api.publicador.tipos.count("BotonPanicoActivado") == 1

    def test_eventos_quedan_en_outbox_y_se_publican_tras_el_commit(self, api):
        api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "R-1", "panic_button_pressed": True})
        assert api.contar_outbox() == 2
        assert api.publicador.tipos == ["BotonPanicoActivado", "TelemetriaRecibida"]

    def test_watchdog_expira_por_el_worker_una_sola_vez_y_se_restaura(self, api):
        api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "R-1"})
        api.reloj.avanzar(61)
        assert api.post("/rikuy/continuidad/evaluar").json()["capsulas_expiradas"] == ["RKY-7429"]
        api.reloj.avanzar(30)
        assert api.post("/rikuy/continuidad/evaluar").json()["capsulas_expiradas"] == []
        estado = api.get("/rikuy/capsulas/RKY-7429").json()
        assert estado["continuidad"]["estado"] == "expirado"
        assert [a["tipo"] for a in estado["alertas_abiertas"]] == ["watchdog"]

        recuperada = api.post(
            "/rikuy/telemetria",
            json={**PAYLOAD_FIRMWARE, "reading_id": "R-2", "recorded_at": api.reloj.ahora().isoformat()},
        ).json()
        assert "WatchdogRestaurado" in recuperada["eventos"]
        assert recuperada["capsula"]["alertas_abiertas"] == []

    def test_geocerca_peligrosa_con_gps_real_alerta(self, api):
        creada = api.post(
            "/rikuy/geocercas",
            json={"portadora_id": "RKY-7429", "nombre": "Sector de riesgo", "latitud": -0.1807, "longitud": -78.4678, "radio_metros": 200, "nivel_riesgo": "peligrosa"},
        )
        assert creada.status_code == 201
        assert len(api.get("/rikuy/geocercas/RKY-7429").json()) == 1
        respuesta = api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "R-1", "location_source": "modulo_gps"})
        assert "AlertaGeocercaActivada" in respuesta.json()["eventos"]
        assert api.delete(f"/rikuy/geocercas/{creada.json()['id']}").status_code == 204
        assert api.get("/rikuy/geocercas/RKY-7429").json() == []

    def test_gesto_queda_solicitado_hasta_el_acuse(self, api):
        api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "R-1"})
        envio = api.post("/rikuy/gestos", json={"gesto": "ABRAZO", "remitente_id": "FAM-3018", "capsula_id": "RKY-7429"})
        assert envio.status_code == 202
        datos = envio.json()
        assert datos["estado"] == "solicitado" and datos["patron"]["encendido_ms"] == 1200
        # La cápsula recibe el mismo id que luego usa para el acuse.
        assert api.publicador.ultimo("GestoHapticoSolicitado").solicitud_id == datos["id"]
        acuse = api.post(f"/rikuy/gestos/{datos['id']}/acuse", json={"entregado": True})
        assert acuse.json()["estado"] == "entregado"

    def test_gesto_sin_acuse_a_tiempo(self, api):
        api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "R-1"})
        envio = api.post("/rikuy/gestos", json={"gesto": "BESO", "remitente_id": "FAM-3018", "capsula_id": "RKY-7429"}).json()
        api.reloj.avanzar(20)
        assert api.get(f"/rikuy/gestos/{envio['id']}").json()["estado"] == "sin_acuse"

    def test_errores_controlados(self, api):
        assert api.get("/rikuy/capsulas/RKY-0000").status_code == 404
        assert api.post("/rikuy/gestos", json={"gesto": "BESO", "remitente_id": "FAM-1", "capsula_id": "RKY-0000"}).status_code == 404
        assert api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "heart_rate_bpm": 500}).status_code == 422

# ============================================================ aviso en vivo a la Cuidadora
def test_publicador_avisa_tambien_a_la_cuidadora_vinculada(monkeypatch):
    from app.domain.safety.eventos import AlertaCaidaDetectada

    enviados = []

    async def broadcast_falso(**kwargs):
        enviados.append(kwargs)

    async def buscar(portadora_id):
        return ["FAM-3018"] if portadora_id == "RKY-7429" else []

    async def sin_codigo(portadora_id):
        return None

    monkeypatch.setattr(modulo_router.ws_manager, "broadcast_to_pair", broadcast_falso)
    publicador = modulo_router.PublicadorWebSocketSafety(buscar_cuidadoras=buscar, buscar_codigo=sin_codigo)
    ahora = datetime.now(timezone.utc)
    eventos = [
        AlertaCaidaDetectada(capsula_id="RKY-7429", portadora_id="RKY-7429", ocurrido_en=ahora, alerta_id="ALR-1", pico_g=3.2),
        AlertaCaidaDetectada(capsula_id="RKY-0001", portadora_id="RKY-0001", ocurrido_en=ahora, alerta_id="ALR-2", pico_g=3.0),
    ]
    asyncio.run(publicador.publicar(eventos))
    assert enviados[0]["event_type"] == "rikuy.AlertaCaidaDetectada"
    assert enviados[0]["caregiver_id"] == "FAM-3018"
    # Sin vínculo, el aviso igual llega a la Portadora.
    assert enviados[1]["caregiver_id"] is None and enviados[1]["carrier_id"] == "RKY-0001"


def test_estoy_bien_cierra_la_alerta_de_caida_y_avisa_a_la_familia(api):
    api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "C-1", "accel_magnitude_g": 3.2, "fall_confirmed": True})
    assert [a["tipo"] for a in api.get("/rikuy/capsulas/RKY-7429").json()["alertas_abiertas"]] == ["caida"]

    respuesta = api.post("/rikuy/capsulas/RKY-7429/caida/cancelar").json()
    assert respuesta["cancelada"] is True and respuesta["alerta_id"]
    assert respuesta["capsula"]["alertas_abiertas"] == []
    assert api.publicador.ultimo("AlertaCaidaCancelada").alerta_id == respuesta["alerta_id"]
    # Persistido: una nueva consulta ya no la ve abierta.
    assert api.get("/rikuy/capsulas/RKY-7429").json()["alertas_abiertas"] == []

    # Sin caída abierta no inventa nada.
    otra = api.post("/rikuy/capsulas/RKY-7429/caida/cancelar").json()
    assert otra["cancelada"] is False
    assert api.publicador.tipos.count("AlertaCaidaCancelada") == 1
    assert api.post("/rikuy/capsulas/NO-EXISTE/caida/cancelar").status_code == 404


def test_publicador_avisa_a_todas_las_cuidadoras_de_las_cuentas_nuevas(monkeypatch):
    from app.domain.safety.eventos import BotonPanicoActivado

    pares, directos = [], []

    async def broadcast_falso(**kwargs):
        pares.append(kwargs)

    async def directo_falso(destino, sobre):
        directos.append((destino, sobre))

    async def buscar(portadora_id):
        return ["uuid-mama", "uuid-tia"]

    async def codigo(portadora_id):
        return "KRY-1111"

    monkeypatch.setattr(modulo_router.ws_manager, "broadcast_to_pair", broadcast_falso)
    monkeypatch.setattr(modulo_router.ws_manager, "send_to_id", directo_falso)
    publicador = modulo_router.PublicadorWebSocketSafety(buscar_cuidadoras=buscar, buscar_codigo=codigo)
    ahora = datetime.now(timezone.utc)
    asyncio.run(publicador.publicar([BotonPanicoActivado(capsula_id="uuid-cami", portadora_id="uuid-cami", ocurrido_en=ahora, alerta_id="ALR-9")]))
    assert pares[0]["carrier_id"] == "uuid-cami" and pares[0]["caregiver_id"] == "uuid-mama"
    assert directos[0][0] == "uuid-tia" and directos[0][1]["type"] == "rikuy.BotonPanicoActivado"
    # La pulsera escucha en /ws/KRY-1111 (el código de la cuenta): también recibe el evento.
    assert directos[1][0] == "KRY-1111"


def test_cuentas_nuevas_vinculo_y_codigo_de_pulsera(api):
    import uuid as _uuid
    from app.infrastructure.persistence.models import AuthUserModel, CareLinkModel

    camila, mama = str(_uuid.uuid4()), str(_uuid.uuid4())

    async def crear():
        async with modulo_router.AsyncSessionLocal() as sesion:
            for uid, codigo, usuario in ((camila, "KRY-1111", "cami_t"), (mama, "KRY-2222", "mama_t")):
                sesion.add(AuthUserModel(id=uid, link_code=codigo, username=usuario, first_name="X", last_name="Y", password_hash="h"))
            sesion.add(CareLinkModel(id=str(_uuid.uuid4()), carrier_user_id=camila, caregiver_user_id=mama, status="ACTIVE"))
            await sesion.commit()

    asyncio.run(crear())
    assert asyncio.run(modulo_router.cuidadoras_vinculadas(camila)) == [mama]
    assert asyncio.run(modulo_router.resolver_portadora("kry-1111")) == camila
    assert asyncio.run(modulo_router.resolver_portadora("RKY-7429")) == "RKY-7429"
    # La pulsera configurada con el código guarda la cápsula con el id de la cuenta.
    api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "carrier_id": "KRY-1111", "reading_id": "K-1"})
    assert api.get(f"/rikuy/capsulas/{camila}").status_code == 200
    assert asyncio.run(modulo_router.codigo_de_cuenta(camila)) == "KRY-1111"
    # Mamá puede mandar un gesto usando el código de la pulsera.
    envio = api.post("/rikuy/gestos", json={"gesto": "ABRAZO", "remitente_id": mama, "capsula_id": "KRY-1111"})
    assert envio.status_code == 202


def test_gps_del_celular_y_pulsera_se_combinan(api):
    """El celular manda la posición real; la pulsera, pulso y batería. Ninguno borra lo del otro."""
    api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "P-1", "location_source": "respaldo_configurado"})
    celular = {"carrier_id": "RKY-7429", "reading_id": "T-1", "latitude": -0.2105, "longitude": -78.489,
               "location_source": "telefono", "location_accuracy_m": 6}
    sensores = api.post("/rikuy/telemetria", json=celular).json()["capsula"]["sensores"]
    assert sensores["coordenada"]["origen"] == "telefono" and sensores["coordenada"]["es_respaldo"] is False
    assert sensores["frecuencia_cardiaca"]["valor"] == 78 and sensores["bateria"]["valor"] == 80
    # La pulsera vuelve a mandar su punto de respaldo: el mapa sigue mostrando el GPS del celular.
    sensores = api.post("/rikuy/telemetria", json={**PAYLOAD_FIRMWARE, "reading_id": "P-2", "heart_rate_bpm": 90,
                                                   "location_source": "respaldo_configurado"}).json()["capsula"]["sensores"]
    assert sensores["coordenada"]["origen"] == "telefono" and sensores["frecuencia_cardiaca"]["valor"] == 90
