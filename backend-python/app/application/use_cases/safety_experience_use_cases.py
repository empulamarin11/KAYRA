"""Casos de uso de safety / Rikuy y sus puertos (capa de aplicación).

Cada caso de uso sigue el mismo flujo hexagonal:

1. carga el agregado mediante un puerto de repositorio,
2. delega la decisión al dominio (CapsulaIoT, Geocerca, EnvioGestoHaptico),
3. guarda cambios y eventos (outbox) en UNA transacción con la Unidad de Trabajo,
4. publica los eventos en tiempo real sólo DESPUÉS del commit.

Los puertos son clases abstractas: la infraestructura aporta los adaptadores
(SQLite, WebSocket) y las pruebas pueden usar dobles en memoria.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Sequence


from app.domain.communication.gestos_hapticos import EnvioGestoHaptico, patron_para
from app.domain.communication.lenguaje import GestoAfectivo
from app.domain.safety.eventos import EventoSafety
from app.domain.safety.lenguaje import CapsulaIoT, Geocerca, PatronHaptico, TelemetriaBiometrica


# =============================================================================== puertos
class RelojPort(ABC):
    @abstractmethod
    def ahora(self) -> datetime: ...


class RelojSistema(RelojPort):
    def ahora(self) -> datetime:
        return datetime.now(timezone.utc)


class RepositorioCapsulasPort(ABC):
    @abstractmethod
    async def obtener(self, capsula_id: str) -> CapsulaIoT | None: ...

    @abstractmethod
    async def guardar(self, capsula: CapsulaIoT) -> None: ...

    @abstractmethod
    async def listar_en_linea(self) -> list[CapsulaIoT]: ...

    @abstractmethod
    async def lectura_ya_procesada(self, lectura_id: str) -> bool: ...

    @abstractmethod
    async def marcar_lectura_procesada(self, telemetria: TelemetriaBiometrica) -> None: ...


class RepositorioGeocercasPort(ABC):
    @abstractmethod
    async def listar(self, portadora_id: str) -> list[Geocerca]: ...

    @abstractmethod
    async def agregar(self, portadora_id: str, geocerca: Geocerca) -> None: ...

    @abstractmethod
    async def desactivar(self, geocerca_id: str) -> bool: ...


class RepositorioGestosPort(ABC):
    @abstractmethod
    async def obtener(self, envio_id: str) -> EnvioGestoHaptico | None: ...

    @abstractmethod
    async def guardar(self, envio: EnvioGestoHaptico) -> None: ...


class UnidadTrabajoSafetyPort(ABC):
    """Agrupa repositorios y outbox en una sola transacción. Los repositorios no hacen commit."""

    capsulas: RepositorioCapsulasPort
    geocercas: RepositorioGeocercasPort
    gestos: RepositorioGestosPort

    @abstractmethod
    async def registrar_eventos(self, eventos: Sequence[EventoSafety]) -> None: ...

    @abstractmethod
    async def confirmar(self) -> None: ...

    @abstractmethod
    async def revertir(self) -> None: ...


class PublicadorEventosSafetyPort(ABC):
    """Entrega eventos en tiempo real. Sólo se invoca después de un commit exitoso."""

    @abstractmethod
    async def publicar(self, eventos: Sequence[EventoSafety]) -> None: ...


# ========================================================================= resultados
@dataclass(frozen=True)
class ResultadoTelemetria:
    procesada: bool
    capsula: CapsulaIoT
    eventos: tuple[EventoSafety, ...] = ()


@dataclass(frozen=True)
class ResultadoContinuidad:
    capsulas_expiradas: tuple[str, ...] = ()
    eventos: tuple[EventoSafety, ...] = field(default_factory=tuple)


class CapsulaNoEncontrada(LookupError):
    pass


class EnvioNoEncontrado(LookupError):
    pass


# ======================================================================== casos de uso
class _CasoDeUsoSafety:
    def __init__(self, uow: UnidadTrabajoSafetyPort, publicador: PublicadorEventosSafetyPort, reloj: RelojPort | None = None):
        self.uow = uow
        self.publicador = publicador
        self.reloj = reloj or RelojSistema()

    async def _confirmar_y_publicar(self, eventos: Sequence[EventoSafety]) -> None:
        try:
            await self.uow.registrar_eventos(eventos)
            await self.uow.confirmar()
        except Exception:
            await self.uow.revertir()
            raise
        if eventos:
            await self.publicador.publicar(eventos)


class RegistrarTelemetriaRikuy(_CasoDeUsoSafety):
    """Recibe una lectura de la cápsula y deja que CapsulaIoT decida alertas y eventos."""

    async def ejecutar(self, telemetria: TelemetriaBiometrica, portadora_id: str | None = None) -> ResultadoTelemetria:
        ahora = self.reloj.ahora()
        capsula = await self.uow.capsulas.obtener(telemetria.capsula_id)
        if capsula is None:
            capsula = CapsulaIoT(telemetria.capsula_id, portadora_id or telemetria.capsula_id)
        if await self.uow.capsulas.lectura_ya_procesada(telemetria.identificador_lectura):
            return ResultadoTelemetria(procesada=False, capsula=capsula)

        geocercas = await self.uow.geocercas.listar(capsula.portadora_id)
        capsula.recibir_telemetria(telemetria, geocercas, ahora)
        eventos = capsula.extraer_eventos()
        await self.uow.capsulas.guardar(capsula)
        await self.uow.capsulas.marcar_lectura_procesada(telemetria)
        await self._confirmar_y_publicar(eventos)
        return ResultadoTelemetria(procesada=True, capsula=capsula, eventos=eventos)


class EvaluarContinuidadRikuy(_CasoDeUsoSafety):
    """Lo ejecuta un worker periódico: expira watchdogs sin depender de un endpoint manual."""

    async def ejecutar(self) -> ResultadoContinuidad:
        ahora = self.reloj.ahora()
        expiradas: list[str] = []
        eventos: list[EventoSafety] = []
        for capsula in await self.uow.capsulas.listar_en_linea():
            if capsula.evaluar_continuidad(ahora):
                expiradas.append(capsula.identificador)
                eventos.extend(capsula.extraer_eventos())
                await self.uow.capsulas.guardar(capsula)
        await self._confirmar_y_publicar(eventos)
        return ResultadoContinuidad(tuple(expiradas), tuple(eventos))


class ConsultarCapsulaRikuy(_CasoDeUsoSafety):
    async def ejecutar(self, capsula_id: str) -> CapsulaIoT:
        capsula = await self.uow.capsulas.obtener(capsula_id)
        if capsula is None:
            raise CapsulaNoEncontrada(capsula_id)
        return capsula


class CancelarCaidaRikuy(_CasoDeUsoSafety):
    """Pantalla 12 · "Estoy bien": cierra la alerta de caída y avisa a la familia que todo está bien."""

    async def ejecutar(self, capsula_id: str) -> tuple[CapsulaIoT, str | None]:
        capsula = await self.uow.capsulas.obtener(capsula_id)
        if capsula is None:
            raise CapsulaNoEncontrada(capsula_id)
        alerta_id = capsula.cancelar_caida(self.reloj.ahora())
        eventos = capsula.extraer_eventos()
        if alerta_id:
            await self.uow.capsulas.guardar(capsula)
        await self._confirmar_y_publicar(eventos)
        return capsula, alerta_id


class GestionarGeocercas(_CasoDeUsoSafety):
    async def listar(self, portadora_id: str) -> list[Geocerca]:
        return await self.uow.geocercas.listar(portadora_id)

    async def crear(self, portadora_id: str, geocerca: Geocerca) -> Geocerca:
        await self.uow.geocercas.agregar(portadora_id, geocerca)
        await self._confirmar_y_publicar(())
        return geocerca

    async def eliminar(self, geocerca_id: str) -> bool:
        eliminada = await self.uow.geocercas.desactivar(geocerca_id)
        await self._confirmar_y_publicar(())
        return eliminada


class EnviarGestoAfectivo(_CasoDeUsoSafety):
    """Solicita un toque, abrazo o beso. Queda SOLICITADO hasta el acuse de la cápsula."""

    async def ejecutar(self, gesto: GestoAfectivo, remitente_id: str, capsula_id: str) -> EnvioGestoHaptico:
        ahora = self.reloj.ahora()
        capsula = await self.uow.capsulas.obtener(capsula_id)
        if capsula is None:
            raise CapsulaNoEncontrada(capsula_id)
            
        patron = patron_para(gesto)
        # El id de la solicitud que viaja a la cápsula ES el id del envío: así su acuse lo encuentra.
        solicitud_id = capsula.solicitar_gesto_haptico(
            PatronHaptico(gesto.value.lower(), patron.pulsos, patron.encendido_ms, patron.apagado_ms),
            solicitado_por=remitente_id,
            ahora=ahora,
        )
        envio = EnvioGestoHaptico(
            identificador=solicitud_id,
            gesto=gesto,
            remitente_id=remitente_id,
            destinatario_id=capsula.portadora_id,
            solicitado_en=ahora,
        )
        await self.uow.gestos.guardar(envio)
        await self._confirmar_y_publicar(capsula.extraer_eventos())
        return envio


class ConfirmarAcuseGesto(_CasoDeUsoSafety):
    async def ejecutar(self, envio_id: str, entregado: bool, motivo: str = "") -> EnvioGestoHaptico:
        envio = await self.uow.gestos.obtener(envio_id)
        if envio is None:
            raise EnvioNoEncontrado(envio_id)
        ahora = self.reloj.ahora()
        envio.evaluar_tiempo_acuse(ahora)
        # Un acuse tardío o repetido no cambia un envío ya finalizado (idempotente).
        if not envio.finalizado:
            if entregado:
                envio.confirmar_entrega(ahora)
            else:
                envio.marcar_fallo(motivo)
        await self.uow.gestos.guardar(envio)
        await self._confirmar_y_publicar(())
        return envio


class ConsultarGesto(_CasoDeUsoSafety):
    async def ejecutar(self, envio_id: str) -> EnvioGestoHaptico:
        envio = await self.uow.gestos.obtener(envio_id)
        if envio is None:
            raise EnvioNoEncontrado(envio_id)
        if envio.evaluar_tiempo_acuse(self.reloj.ahora()):
            await self.uow.gestos.guardar(envio)
            await self._confirmar_y_publicar(())
        return envio