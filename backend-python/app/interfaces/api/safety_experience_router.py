"""Adaptador primario HTTP de safety / Rikuy (prefijo ``/rikuy``).

El router sólo traduce HTTP ↔ aplicación: valida con los esquemas, delega en los
casos de uso y arma la respuesta. No modifica ``main.py``: el Integrante 1 lo
registra con ``app.include_router(router)`` y arranca ``vigilar_continuidad`` en
el ``lifespan`` para que el watchdog expire solo.
"""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from typing import AsyncIterator, Awaitable, Callable, Optional, Sequence

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.safety_experience_use_cases import (
    CapsulaNoEncontrada,
    ConfirmarAcuseGesto,
    CancelarCaidaRikuy,
    ConsultarCapsulaRikuy,
    ConsultarGesto,
    EnviarGestoAfectivo,
    EnvioNoEncontrado,
    EvaluarContinuidadRikuy,
    GestionarGeocercas,
    PublicadorEventosSafetyPort,
    RegistrarTelemetriaRikuy,
    RelojPort,
    RelojSistema,
)
from app.domain.communication.gestos_hapticos import EnvioGestoHaptico
from app.domain.safety.eventos import EventoSafety
from app.domain.safety.lenguaje import CapsulaIoT
from app.infrastructure.persistence import safety_experience_models  # noqa: F401  (registra las tablas rikuy_*)
from app.infrastructure.persistence.database import AsyncSessionLocal
from app.infrastructure.persistence.models import AuthUserModel, CareLinkModel, CarrierModel
from app.infrastructure.persistence.safety_experience_sqlite import SqliteUnidadTrabajoSafety
from app.infrastructure.realtime.ws_manager import ws_manager
from app.interfaces.api.safety_experience_schemas import (
    AcuseGestoRequest,
    GeocercaRequest,
    GestoRequest,
    TelemetriaEsp32Request,
    a_geocerca_dominio,
    a_gesto_dominio,
    a_telemetria_dominio,
    coordenada_a_json,
    geocerca_a_json,
    lectura_a_json,
)

router = APIRouter(prefix="/rikuy", tags=["Rikuy · Safety"])


# ============================================================ adaptadores y composición
BuscarCuidadoras = Callable[[str], Awaitable[list[str]]]


async def resolver_portadora(identificador: str) -> str:
    """La pulsera puede venir configurada con el código de la cuenta (KRY-XXXX). Rikuy guarda la
    cápsula con el id de la cuenta, que es el mismo con el que la app abre su WebSocket.
    Un id que no es un código (cuenta nueva o demo RKY-7429) se deja tal cual."""
    try:
        async with AsyncSessionLocal() as sesion:
            resultado = await sesion.execute(
                select(AuthUserModel.id).where(AuthUserModel.link_code == identificador.strip().upper())
            )
            return resultado.scalar_one_or_none() or identificador
    except Exception:  # sin tabla de cuentas legible, se usa el id recibido
        return identificador


async def codigo_de_cuenta(portadora_id: str) -> Optional[str]:
    """Código KRY-XXXX de la cuenta. La pulsera se conecta con ese código (es el que ve en Mi ID)."""
    try:
        async with AsyncSessionLocal() as sesion:
            resultado = await sesion.execute(select(AuthUserModel.link_code).where(AuthUserModel.id == portadora_id))
            return resultado.scalar_one_or_none()
    except Exception:  # cuenta demo o sin tabla de cuentas: la pulsera usa el mismo id
        return None


async def cuidadoras_vinculadas(portadora_id: str) -> list[str]:
    """Cuidadoras vinculadas a la Portadora: vínculos de las cuentas nuevas (care_links ACTIVE)
    y el vínculo de la demo (carriers.paired_caregiver_id). Sin vínculo, lista vacía."""
    destinos: list[str] = []
    try:
        async with AsyncSessionLocal() as sesion:
            vinculos = await sesion.execute(
                select(CareLinkModel.caregiver_user_id).where(
                    CareLinkModel.carrier_user_id == portadora_id, CareLinkModel.status == "ACTIVE"
                )
            )
            destinos.extend(c for c in vinculos.scalars().all() if c)
            demo = await sesion.execute(
                select(CarrierModel.paired_caregiver_id).where(CarrierModel.unique_id == portadora_id)
            )
            pareja = demo.scalar_one_or_none()
            if pareja:
                destinos.append(pareja)
    except Exception:  # sin vínculo legible, el evento igual llega a la Portadora
        pass
    return list(dict.fromkeys(destinos))


class PublicadorWebSocketSafety(PublicadorEventosSafetyPort):
    """Entrega cada evento a la Portadora y a todas sus Cuidadoras vinculadas (Mamá Elena)."""

    def __init__(
        self,
        buscar_cuidadoras: BuscarCuidadoras = cuidadoras_vinculadas,
        buscar_codigo: Callable[[str], Awaitable[Optional[str]]] = codigo_de_cuenta,
    ) -> None:
        self._buscar_cuidadoras = buscar_cuidadoras
        self._buscar_codigo = buscar_codigo

    async def publicar(self, eventos: Sequence[EventoSafety]) -> None:
        cuidadoras: dict[str, list[str]] = {}
        codigos: dict[str, Optional[str]] = {}
        for evento in eventos:
            try:
                if evento.portadora_id not in cuidadoras:
                    cuidadoras[evento.portadora_id] = await self._buscar_cuidadoras(evento.portadora_id)
                    codigos[evento.portadora_id] = await self._buscar_codigo(evento.portadora_id)
                destinos = cuidadoras[evento.portadora_id]
                tipo = f"rikuy.{evento.tipo}"
                carga = {"version": evento.version, **evento.carga()}
                await ws_manager.broadcast_to_pair(
                    carrier_id=evento.portadora_id,
                    caregiver_id=destinos[0] if destinos else None,
                    event_type=tipo,
                    payload=carga,
                )
                # Más de una cuidadora, y la pulsera conectada con el código KRY-XXXX: mismo sobre.
                otros = list(destinos[1:])
                codigo = codigos[evento.portadora_id]
                if codigo and codigo != evento.portadora_id:
                    otros.append(codigo)
                for otro in otros:
                    await ws_manager.send_to_id(otro, {
                        "type": tipo,
                        "carrier_id": evento.portadora_id,
                        "caregiver_id": otro,
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                        "payload": carga,
                    })
            except Exception:  # la entrega en vivo nunca debe deshacer lo ya confirmado
                continue


async def obtener_sesion_safety() -> AsyncIterator[AsyncSession]:
    async with AsyncSessionLocal() as sesion:
        yield sesion


def obtener_publicador() -> PublicadorEventosSafetyPort:
    return PublicadorWebSocketSafety()


# Reloj compartido; las pruebas lo reemplazan para simular el paso del tiempo.
reloj_safety: RelojPort = RelojSistema()


def _componer(caso, sesion: AsyncSession, publicador: PublicadorEventosSafetyPort):
    return caso(SqliteUnidadTrabajoSafety(sesion), publicador, reloj_safety)


# ================================================================== vistas de salida
def _capsula_a_json(capsula: CapsulaIoT) -> dict:
    w = capsula.watchdog
    t = capsula.ultima_telemetria
    return {
        "capsula_id": capsula.identificador,
        "portadora_id": capsula.portadora_id,
        "continuidad": {
            "estado": w.estado.value,
            "ultimo_latido_en": w.ultimo_latido_en.isoformat() if w.ultimo_latido_en else None,
            "umbral_segundos": w.umbral_segundos,
            "ultima_coordenada_conocida": coordenada_a_json(w.ultima_coordenada_conocida),
        },
        "sensores": None
        if t is None
        else {
            "registrada_en": t.registrada_en.isoformat(),
            "frecuencia_cardiaca": lectura_a_json(t.frecuencia_cardiaca),
            "spo2": lectura_a_json(t.spo2),
            "bateria": lectura_a_json(t.bateria),
            "coordenada": coordenada_a_json(t.coordenada),
        },
        "alertas_abiertas": [
            {
                "id": a.identificador,
                "tipo": a.tipo.value,
                "severidad": a.severidad.value,
                "estado": a.estado.value,
                "creada_en": a.creada_en.isoformat(),
                "coordenada": coordenada_a_json(a.coordenada),
            }
            for a in capsula.alertas_abiertas
        ],
    }


def _envio_a_json(envio: EnvioGestoHaptico) -> dict:
    p = envio.patron
    return {
        "id": envio.identificador,
        "gesto": envio.gesto.value,
        "estado": envio.estado.value,
        "remitente_id": envio.remitente_id,
        "destinatario_id": envio.destinatario_id,
        "solicitado_en": envio.solicitado_en.isoformat(),
        "confirmado_en": envio.confirmado_en.isoformat() if envio.confirmado_en else None,
        "motivo_fallo": envio.motivo_fallo or None,
        "patron": {"pulsos": p.pulsos, "encendido_ms": p.encendido_ms, "apagado_ms": p.apagado_ms, "intensidad": p.intensidad},
    }


# ========================================================================== endpoints
@router.post("/telemetria")
async def registrar_telemetria(
    dto: TelemetriaEsp32Request,
    sesion: AsyncSession = Depends(obtener_sesion_safety),
    publicador: PublicadorEventosSafetyPort = Depends(obtener_publicador),
):
    caso = _componer(RegistrarTelemetriaRikuy, sesion, publicador)
    dto = dto.model_copy(update={"carrier_id": await resolver_portadora(dto.carrier_id)})
    try:
        telemetria = a_telemetria_dominio(dto, caso.reloj.ahora())
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    resultado = await caso.ejecutar(telemetria)
    return {
        "procesada": resultado.procesada,
        "eventos": [e.tipo for e in resultado.eventos],
        "capsula": _capsula_a_json(resultado.capsula),
    }


@router.get("/capsulas/{capsula_id}")
async def consultar_capsula(capsula_id: str, sesion: AsyncSession = Depends(obtener_sesion_safety)):
    try:
        capsula = await _componer(ConsultarCapsulaRikuy, sesion, obtener_publicador()).ejecutar(capsula_id)
    except CapsulaNoEncontrada as error:
        raise HTTPException(status_code=404, detail="Cápsula sin telemetría registrada.") from error
    return _capsula_a_json(capsula)


@router.post("/capsulas/{capsula_id}/caida/cancelar")
async def cancelar_caida(
    capsula_id: str,
    sesion: AsyncSession = Depends(obtener_sesion_safety),
    publicador: PublicadorEventosSafetyPort = Depends(obtener_publicador),
):
    """La Portadora tocó "Estoy bien" en la pantalla 12: se cierra la alerta de caída abierta."""
    try:
        capsula, alerta_id = await _componer(CancelarCaidaRikuy, sesion, publicador).ejecutar(capsula_id)
    except CapsulaNoEncontrada as error:
        raise HTTPException(status_code=404, detail="Cápsula sin telemetría registrada.") from error
    return {"cancelada": alerta_id is not None, "alerta_id": alerta_id, "capsula": _capsula_a_json(capsula)}


@router.post("/continuidad/evaluar")
async def evaluar_continuidad(
    sesion: AsyncSession = Depends(obtener_sesion_safety),
    publicador: PublicadorEventosSafetyPort = Depends(obtener_publicador),
):
    """Ejecuta una ronda del watchdog a demanda (el worker hace lo mismo cada 15 s)."""
    resultado = await _componer(EvaluarContinuidadRikuy, sesion, publicador).ejecutar()
    return {"capsulas_expiradas": list(resultado.capsulas_expiradas)}


@router.get("/geocercas/{portadora_id}")
async def listar_geocercas(portadora_id: str, sesion: AsyncSession = Depends(obtener_sesion_safety)):
    geocercas = await _componer(GestionarGeocercas, sesion, obtener_publicador()).listar(portadora_id)
    return [geocerca_a_json(g) for g in geocercas]


@router.post("/geocercas", status_code=201)
async def crear_geocerca(dto: GeocercaRequest, sesion: AsyncSession = Depends(obtener_sesion_safety)):
    geocerca = await _componer(GestionarGeocercas, sesion, obtener_publicador()).crear(dto.portadora_id, a_geocerca_dominio(dto))
    return geocerca_a_json(geocerca)


@router.delete("/geocercas/{geocerca_id}", status_code=204)
async def eliminar_geocerca(geocerca_id: str, sesion: AsyncSession = Depends(obtener_sesion_safety)):
    if not await _componer(GestionarGeocercas, sesion, obtener_publicador()).eliminar(geocerca_id):
        raise HTTPException(status_code=404, detail="Geocerca no encontrada.")


@router.post("/gestos", status_code=202)
async def enviar_gesto(
    dto: GestoRequest,
    sesion: AsyncSession = Depends(obtener_sesion_safety),
    publicador: PublicadorEventosSafetyPort = Depends(obtener_publicador),
):
    """202 Accepted: el gesto queda SOLICITADO; sólo el acuse de la cápsula lo marca ENTREGADO."""
    try:
        envio = await _componer(EnviarGestoAfectivo, sesion, publicador).ejecutar(
            a_gesto_dominio(dto), dto.remitente_id, await resolver_portadora(dto.capsula_id)
        )
    except CapsulaNoEncontrada as error:
        raise HTTPException(status_code=404, detail="La cápsula aún no se ha conectado.") from error
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return _envio_a_json(envio)


@router.post("/gestos/{envio_id}/acuse")
async def confirmar_acuse(envio_id: str, dto: AcuseGestoRequest, sesion: AsyncSession = Depends(obtener_sesion_safety)):
    try:
        envio = await _componer(ConfirmarAcuseGesto, sesion, obtener_publicador()).ejecutar(envio_id, dto.entregado, dto.motivo)
    except EnvioNoEncontrado as error:
        raise HTTPException(status_code=404, detail="Envío no encontrado.") from error
    return _envio_a_json(envio)


@router.get("/gestos/{envio_id}")
async def consultar_gesto(envio_id: str, sesion: AsyncSession = Depends(obtener_sesion_safety)):
    try:
        envio = await _componer(ConsultarGesto, sesion, obtener_publicador()).ejecutar(envio_id)
    except EnvioNoEncontrado as error:
        raise HTTPException(status_code=404, detail="Envío no encontrado.") from error
    return _envio_a_json(envio)


# ============================================================== worker del watchdog
async def vigilar_continuidad(intervalo_segundos: float = 15.0) -> None:
    """Bucle para el ``lifespan`` de main.py: revisa los watchdogs sin intervención manual.

    Uso (lo agrega el Integrante 1):
        tarea = asyncio.create_task(vigilar_continuidad())
        ...
        tarea.cancel()
    """
    publicador = obtener_publicador()
    while True:
        try:
            async with AsyncSessionLocal() as sesion:
                await _componer(EvaluarContinuidadRikuy, sesion, publicador).ejecutar()
        except asyncio.CancelledError:
            raise
        except Exception:  # un fallo puntual no detiene la vigilancia
            pass
        await asyncio.sleep(intervalo_segundos)