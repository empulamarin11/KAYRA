"""Adaptador primario HTTP del asistente, aislado de la composición de app.main."""

# El router recibe contratos externos, delega traducción a la ACL y no modifica main.py.
from fastapi import APIRouter, Depends, HTTPException

from app.application.ports.assistant_ports import AssistantAuditPort, CircleSupportNotifierPort
from app.application.use_cases.assistant_use_cases import (
    InterpretarComandoAsistenteUseCase,
    ObtenerGuiaAsistenteUseCase,
    RegistrarAvisoRapidoCirculoUseCase,
)
from app.domain.assistant.lenguaje import ComandoAccesibleInterpretado, ComandoRechazado
from app.infrastructure.acl.assistant_acl import (
    traducir_aviso_entrada,
    traducir_aviso_salida,
    traducir_comando_entrada,
    traducir_guia_salida,
    traducir_resultado_comando,
    traducir_rol_guia,
)
from app.interfaces.api.assistant_schemas import AssistantCommandRequest, AssistantQuickAlertRequest


router = APIRouter(prefix="/assistant", tags=["Asistente Okey Kayra"])


class _AuditoriaEnMemoria(AssistantAuditPort):
    """Adaptador local para pruebas y arranque aislado; guarda solo eventos sanitizados."""

    def __init__(self) -> None:
        """Inicializa una colección de eventos que no depende de la base de datos."""
        self.eventos: list[ComandoAccesibleInterpretado | ComandoRechazado] = []

    def registrar(self, evento: ComandoAccesibleInterpretado | ComandoRechazado) -> None:
        """Conserva el evento de dominio sin IDs ni valores de parámetros."""
        self.eventos.append(evento)


class _RegistroCirculoEnMemoria(CircleSupportNotifierPort):
    """Adaptador local que registra solicitudes sin enviar SMS ni contactar operadoras."""

    def __init__(self) -> None:
        """Prepara una lista local para demostrar el punto de extensión del puerto."""
        self.avisos: list[tuple[str, str | None, str]] = []

    def registrar_aviso(
        self,
        id_portadora: str,
        id_cuidadora: str | None,
        mensaje: str,
    ) -> None:
        """Registra el aviso únicamente en memoria y no simula entrega externa."""
        self.avisos.append((id_portadora, id_cuidadora, mensaje))


_auditoria_local = _AuditoriaEnMemoria()
_registro_circulo_local = _RegistroCirculoEnMemoria()


def obtener_caso_interpretar() -> InterpretarComandoAsistenteUseCase:
    """Construye el caso de uso con el puerto de auditoría local intercambiable."""
    return InterpretarComandoAsistenteUseCase(_auditoria_local)


def obtener_caso_guia() -> ObtenerGuiaAsistenteUseCase:
    """Construye la consulta de guía, que solo usa reglas puras del dominio."""
    return ObtenerGuiaAsistenteUseCase()


def obtener_caso_aviso() -> RegistrarAvisoRapidoCirculoUseCase:
    """Construye el caso de aviso con el puerto de registro local intercambiable."""
    return RegistrarAvisoRapidoCirculoUseCase(_registro_circulo_local)


@router.post("/commands")
async def interpretar_comando(
    body: AssistantCommandRequest,
    caso: InterpretarComandoAsistenteUseCase = Depends(obtener_caso_interpretar),
) -> dict:
    """Traduce el DTO entrante, ejecuta reglas y retorna un DTO compatible."""
    try:
        rol, identificador, intencion = traducir_comando_entrada(body.model_dump())
        resultado = caso.ejecutar(rol, intencion)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    respuesta = traducir_resultado_comando(
        rol, identificador, intencion, resultado.respuesta, resultado.evento
    )
    if isinstance(resultado.evento, ComandoRechazado):
        estado_http = 403 if resultado.evento.motivo == "rol_sin_permiso" else 422
        raise HTTPException(status_code=estado_http, detail=respuesta)
    return respuesta


@router.get("/guides/{rol}")
async def obtener_guia(
    rol: str,
    caso: ObtenerGuiaAsistenteUseCase = Depends(obtener_caso_guia),
) -> dict:
    """Entrega una guía accesible por rol y mantiene role en la respuesta HTTP."""
    try:
        rol_dominio = traducir_rol_guia(rol)
        pasos = caso.ejecutar(rol_dominio)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return traducir_guia_salida(rol_dominio, pasos)


@router.post("/quick-alert")
async def registrar_aviso_rapido(
    body: AssistantQuickAlertRequest,
    caso: RegistrarAvisoRapidoCirculoUseCase = Depends(obtener_caso_aviso),
) -> dict:
    """Registra el aviso para el círculo, sin simular un envío real de SMS."""
    try:
        id_portadora, id_cuidadora, mensaje = traducir_aviso_entrada(body.model_dump())
        resultado = caso.ejecutar(id_portadora, id_cuidadora, mensaje)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return traducir_aviso_salida(
        id_portadora, id_cuidadora, resultado.registrado, resultado.mensaje
    )
