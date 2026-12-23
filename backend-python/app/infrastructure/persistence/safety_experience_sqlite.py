"""Adaptadores SQLite de safety / Rikuy (implementan los puertos de la aplicación).

Los repositorios sólo leen y escriben en la sesión; nunca hacen ``commit``. La
Unidad de Trabajo es la única que confirma o revierte, así lectura, alertas,
watchdog y eventos de la outbox quedan en una sola transacción.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
from typing import Sequence

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.safety_experience_use_cases import (
    RepositorioCapsulasPort,
    RepositorioGeocercasPort,
    RepositorioGestosPort,
    UnidadTrabajoSafetyPort,
)
from app.domain.communication.gestos_hapticos import EnvioGestoHaptico, EstadoEnvioGesto
from app.domain.safety.eventos import EventoSafety
from app.domain.safety.lenguaje import (
    AlertaSeguridad,
    CapsulaIoT,
    CoordenadaGPS,
    EstadoAlerta,
    EstadoContinuidad,
    EstadoLectura,
    Geocerca,
    LecturaSensor,
    NivelRiesgo,
    OrigenUbicacion,
    Severidad,
    TelemetriaBiometrica,
    TipoAlerta,
    WatchdogContinuidad,
)
from app.infrastructure.persistence.safety_experience_models import (
    AlertaRikuyModel,
    CapsulaRikuyModel,
    EnvioGestoModel,
    EventoOutboxModel,
    GeocercaRikuyModel,
    LecturaProcesadaModel,
)

# Alertas que se recargan en el agregado para deduplicar (la ventana más larga es 10 min).
VENTANA_ALERTAS_RECIENTES = timedelta(minutes=30)


def _con_zona(instante: datetime | None) -> datetime | None:
    """SQLite pierde la zona horaria al guardar: se restaura como UTC."""
    if instante is None:
        return None
    return instante if instante.tzinfo else instante.replace(tzinfo=timezone.utc)


def _coordenada(latitud: float | None, longitud: float | None, origen: str | None) -> CoordenadaGPS | None:
    if latitud is None or longitud is None:
        return None
    return CoordenadaGPS(latitud, longitud, origen=OrigenUbicacion(origen or OrigenUbicacion.DESCONOCIDO.value))


def _lectura_a_json(lectura: LecturaSensor) -> dict:
    return {"estado": lectura.estado.value, "valor": lectura.valor, "medida_en": lectura.medida_en.isoformat() if lectura.medida_en else None}


def _lectura_desde_json(datos: dict) -> LecturaSensor:
    medida = datos.get("medida_en")
    return LecturaSensor(EstadoLectura(datos["estado"]), datos.get("valor"), datetime.fromisoformat(medida) if medida else None)


def _telemetria_a_json(t: TelemetriaBiometrica) -> dict:
    return {
        "identificador_lectura": t.identificador_lectura,
        "registrada_en": t.registrada_en.isoformat(),
        "frecuencia_cardiaca": _lectura_a_json(t.frecuencia_cardiaca),
        "spo2": _lectura_a_json(t.spo2),
        "bateria": _lectura_a_json(t.bateria),
        "coordenada": None
        if t.coordenada is None
        else {"latitud": t.coordenada.latitud, "longitud": t.coordenada.longitud, "origen": t.coordenada.origen.value},
    }


def _telemetria_desde_json(capsula_id: str, datos: dict) -> TelemetriaBiometrica:
    c = datos.get("coordenada")
    return TelemetriaBiometrica(
        identificador_lectura=datos["identificador_lectura"],
        capsula_id=capsula_id,
        registrada_en=datetime.fromisoformat(datos["registrada_en"]),
        frecuencia_cardiaca=_lectura_desde_json(datos["frecuencia_cardiaca"]),
        spo2=_lectura_desde_json(datos["spo2"]),
        bateria=_lectura_desde_json(datos["bateria"]),
        coordenada=None if c is None else _coordenada(c["latitud"], c["longitud"], c["origen"]),
    )


# ===================================================================== repositorios
class SqliteCapsulasRikuy(RepositorioCapsulasPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion

    async def obtener(self, capsula_id: str) -> CapsulaIoT | None:
        fila = await self.sesion.get(CapsulaRikuyModel, capsula_id)
        if fila is None:
            return None
        return await self._a_dominio(fila)

    async def listar_en_linea(self) -> list[CapsulaIoT]:
        filas = await self.sesion.scalars(
            select(CapsulaRikuyModel).where(CapsulaRikuyModel.estado_continuidad == EstadoContinuidad.EN_LINEA.value)
        )
        return [await self._a_dominio(fila) for fila in filas]

    async def guardar(self, capsula: CapsulaIoT) -> None:
        fila = await self.sesion.get(CapsulaRikuyModel, capsula.identificador)
        if fila is None:
            fila = CapsulaRikuyModel(capsula_id=capsula.identificador)
            self.sesion.add(fila)
        w = capsula.watchdog
        coordenada = w.ultima_coordenada_conocida
        fila.portadora_id = capsula.portadora_id
        fila.umbral_watchdog_segundos = w.umbral_segundos
        fila.estado_continuidad = w.estado.value
        fila.ultimo_latido_en = w.ultimo_latido_en
        fila.ultima_latitud = coordenada.latitud if coordenada else None
        fila.ultima_longitud = coordenada.longitud if coordenada else None
        fila.ultimo_origen_ubicacion = coordenada.origen.value if coordenada else None
        fila.ultima_telemetria = _telemetria_a_json(capsula.ultima_telemetria) if capsula.ultima_telemetria else None
        await self.sesion.flush()
        for alerta in capsula.alertas:
            await self.sesion.merge(
                AlertaRikuyModel(
                    alerta_id=alerta.identificador,
                    capsula_id=alerta.capsula_id,
                    portadora_id=alerta.portadora_id,
                    tipo=alerta.tipo.value,
                    severidad=alerta.severidad.value,
                    estado=alerta.estado.value,
                    clave_deduplicacion=alerta.clave_deduplicacion,
                    creada_en=alerta.creada_en,
                    latitud=alerta.coordenada.latitud if alerta.coordenada else None,
                    longitud=alerta.coordenada.longitud if alerta.coordenada else None,
                    origen_ubicacion=alerta.coordenada.origen.value if alerta.coordenada else None,
                )
            )

    async def lectura_ya_procesada(self, lectura_id: str) -> bool:
        return await self.sesion.get(LecturaProcesadaModel, lectura_id) is not None

    async def marcar_lectura_procesada(self, telemetria: TelemetriaBiometrica) -> None:
        self.sesion.add(
            LecturaProcesadaModel(
                lectura_id=telemetria.identificador_lectura,
                capsula_id=telemetria.capsula_id,
                registrada_en=telemetria.registrada_en,
            )
        )

    async def _a_dominio(self, fila: CapsulaRikuyModel) -> CapsulaIoT:
        watchdog = WatchdogContinuidad(
            capsula_id=fila.capsula_id,
            umbral_segundos=fila.umbral_watchdog_segundos,
            estado=EstadoContinuidad(fila.estado_continuidad),
            ultimo_latido_en=_con_zona(fila.ultimo_latido_en),
            ultima_coordenada_conocida=_coordenada(fila.ultima_latitud, fila.ultima_longitud, fila.ultimo_origen_ubicacion),
        )
        desde = datetime.now(timezone.utc) - VENTANA_ALERTAS_RECIENTES
        filas_alertas = await self.sesion.scalars(
            select(AlertaRikuyModel).where(
                AlertaRikuyModel.capsula_id == fila.capsula_id,
                (AlertaRikuyModel.estado != EstadoAlerta.CERRADA.value) | (AlertaRikuyModel.creada_en >= desde),
            )
        )
        alertas = [
            AlertaSeguridad(
                identificador=a.alerta_id,
                capsula_id=a.capsula_id,
                portadora_id=a.portadora_id,
                tipo=TipoAlerta(a.tipo),
                clave_deduplicacion=a.clave_deduplicacion,
                creada_en=_con_zona(a.creada_en),
                coordenada=_coordenada(a.latitud, a.longitud, a.origen_ubicacion),
                severidad=Severidad(a.severidad),
                estado=EstadoAlerta(a.estado),
            )
            for a in filas_alertas
        ]
        ultima = _telemetria_desde_json(fila.capsula_id, fila.ultima_telemetria) if fila.ultima_telemetria else None
        return CapsulaIoT(fila.capsula_id, fila.portadora_id, watchdog, alertas, ultima)


class SqliteGeocercasRikuy(RepositorioGeocercasPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion

    async def listar(self, portadora_id: str) -> list[Geocerca]:
        filas = await self.sesion.scalars(
            select(GeocercaRikuyModel).where(GeocercaRikuyModel.portadora_id == portadora_id, GeocercaRikuyModel.activa)
        )
        return [
            Geocerca(
                f.geocerca_id,
                f.nombre,
                CoordenadaGPS(f.latitud, f.longitud, f.nombre, OrigenUbicacion.RESPALDO_CONFIGURADO),
                f.radio_metros,
                NivelRiesgo(f.nivel_riesgo),
            )
            for f in filas
        ]

    async def agregar(self, portadora_id: str, geocerca: Geocerca) -> None:
        self.sesion.add(
            GeocercaRikuyModel(
                geocerca_id=geocerca.identificador,
                portadora_id=portadora_id,
                nombre=geocerca.nombre,
                latitud=geocerca.centro.latitud,
                longitud=geocerca.centro.longitud,
                radio_metros=geocerca.radio_metros,
                nivel_riesgo=geocerca.nivel_riesgo.value,
                activa=True,
            )
        )

    async def desactivar(self, geocerca_id: str) -> bool:
        resultado = await self.sesion.execute(
            update(GeocercaRikuyModel).where(GeocercaRikuyModel.geocerca_id == geocerca_id).values(activa=False)
        )
        return resultado.rowcount > 0


class SqliteGestosRikuy(RepositorioGestosPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion

    async def obtener(self, envio_id: str) -> EnvioGestoHaptico | None:
        f = await self.sesion.get(EnvioGestoModel, envio_id)
        if f is None:
            return None
        return EnvioGestoHaptico(
            identificador=f.envio_id,
            gesto=f.gesto,
            remitente_id=f.remitente_id,
            destinatario_id=f.destinatario_id,
            solicitado_en=_con_zona(f.solicitado_en),
            estado=EstadoEnvioGesto(f.estado),
            confirmado_en=_con_zona(f.confirmado_en),
            motivo_fallo=f.motivo_fallo,
        )

    async def guardar(self, envio: EnvioGestoHaptico) -> None:
        await self.sesion.merge(
            EnvioGestoModel(
                envio_id=envio.identificador,
                gesto=envio.gesto.value,
                remitente_id=envio.remitente_id,
                destinatario_id=envio.destinatario_id,
                estado=envio.estado.value,
                solicitado_en=envio.solicitado_en,
                confirmado_en=envio.confirmado_en,
                motivo_fallo=envio.motivo_fallo,
            )
        )


# ================================================================ unidad de trabajo
class SqliteUnidadTrabajoSafety(UnidadTrabajoSafetyPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion
        self.capsulas = SqliteCapsulasRikuy(sesion)
        self.geocercas = SqliteGeocercasRikuy(sesion)
        self.gestos = SqliteGestosRikuy(sesion)

    async def registrar_eventos(self, eventos: Sequence[EventoSafety]) -> None:
        for evento in eventos:
            self.sesion.add(
                EventoOutboxModel(
                    tipo=evento.tipo,
                    version=evento.version,
                    capsula_id=evento.capsula_id,
                    carga=json.dumps(evento.carga(), ensure_ascii=False, default=str),
                    ocurrido_en=evento.ocurrido_en,
                    publicado=False,
                )
            )

    async def confirmar(self) -> None:
        await self.sesion.commit()

    async def revertir(self) -> None:
        await self.sesion.rollback()