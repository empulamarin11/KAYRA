"""Casos de uso del asistente: coordinan dominio y puertos sin conocer FastAPI."""

# El flujo entra con nombres españoles ya traducidos por la ACL y sale como resultados de aplicación.
from dataclasses import dataclass

from app.application.ports.assistant_ports import AssistantAuditPort, CircleSupportNotifierPort
from app.domain.assistant.lenguaje import (
    AsistenteOkeyKayra,
    ComandoAccesibleInterpretado,
    ComandoRechazado,
    IntencionAsistente,
    PasoGuiaAccesible,
    RespuestaAccesible,
)


@dataclass(frozen=True)
class ResultadoInterpretacion:
    """Resultado de aplicación que mantiene juntos respuesta accesible y evento."""

    respuesta: RespuestaAccesible
    evento: ComandoAccesibleInterpretado | ComandoRechazado


@dataclass(frozen=True)
class ResultadoAvisoCirculo:
    """Confirmación de aplicación que aclara el alcance real del registro del aviso."""

    registrado: bool
    mensaje: str


class InterpretarComandoAsistenteUseCase:
    """Caso de uso que delega permisos en el agregado y audita su evento inmutable."""

    def __init__(self, auditoria: AssistantAuditPort) -> None:
        """Recibe el puerto de auditoría por inyección, sin importar su adaptador."""
        self._auditoria = auditoria

    def ejecutar(self, rol: str, intencion: IntencionAsistente) -> ResultadoInterpretacion:
        """Interpreta una intención y registra solo el evento sin datos sensibles."""
        agregado = AsistenteOkeyKayra(rol)
        evento, respuesta = agregado.interpretar(intencion)
        self._auditoria.registrar(evento)
        return ResultadoInterpretacion(respuesta=respuesta, evento=evento)


class ObtenerGuiaAsistenteUseCase:
    """Caso de consulta que devuelve instrucciones puras del dominio para un rol."""

    def ejecutar(self, rol: str) -> tuple[PasoGuiaAccesible, ...]:
        """Obtiene la guía paso a paso sin requerir puertos de infraestructura."""
        return AsistenteOkeyKayra.obtener_guia(rol)


class RegistrarAvisoRapidoCirculoUseCase:
    """Caso de uso que solicita registrar un aviso, sin simular el envío de SMS."""

    _mensaje_registro = (
        "Aviso registrado en la red de apoyo del círculo. "
        "No se ha enviado SMS ni confirmado entrega por operadora."
    )

    def __init__(self, notificador: CircleSupportNotifierPort) -> None:
        """Recibe el puerto que conoce cómo registrar avisos para el círculo."""
        self._notificador = notificador

    def ejecutar(
        self,
        id_portadora: str,
        id_cuidadora: str | None,
        mensaje: str,
    ) -> ResultadoAvisoCirculo:
        """Registra el aviso vía puerto y explicita que no existe envío SMS real."""
        mensaje_normalizado = mensaje.strip()
        # Invariante de aplicación: el registro necesita identificar a la Portadora origen.
        if not id_portadora.strip():
            raise ValueError("El aviso rápido requiere la identidad de la Portadora.")
        # Invariante de aplicación: no se registra una alerta vacía en la red del círculo.
        if not mensaje_normalizado:
            raise ValueError("El aviso rápido requiere un mensaje no vacío.")
        self._notificador.registrar_aviso(id_portadora, id_cuidadora, mensaje_normalizado)
        return ResultadoAvisoCirculo(registrado=True, mensaje=self._mensaje_registro)
