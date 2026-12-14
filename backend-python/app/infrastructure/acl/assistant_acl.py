"""Capa Anticorrupción que traduce los contratos externos al dominio assistant."""

# Esta infraestructura mapea role/unique_id y carrier_id/caregiver_id a rol e identificadores españoles.
from typing import Any, Mapping

from app.domain.assistant.lenguaje import IntencionAsistente, ParametroComando, PasoGuiaAccesible, RespuestaAccesible


_ROLES_EXTERNOS_A_DOMINIO = {
    "carrier": "Portadora",
    "portadora": "Portadora",
    "caregiver": "Cuidadora",
    "cuidadora": "Cuidadora",
}
_ROLES_DOMINIO_A_TRANSPORTE = {"Portadora": "carrier", "Cuidadora": "caregiver"}


def traducir_rol_externo(rol: str | None, identificador: str | None = None) -> str:
    """Convierte role/rol y prefijos RKY/FAM al rol español del dominio."""
    # role/rol conserva el campo externo; sus valores carrier/caregiver se vuelven Portadora/Cuidadora.
    rol_normalizado = rol.strip().casefold() if rol else ""
    rol_dominio = _ROLES_EXTERNOS_A_DOMINIO.get(rol_normalizado)
    rol_por_identificador = None
    if identificador:
        prefijo = identificador.strip().upper()[:3]
        rol_por_identificador = {"RKY": "Portadora", "FAM": "Cuidadora"}.get(prefijo)
    if rol and rol_dominio is None:
        raise ValueError("El campo role/rol debe identificar carrier o caregiver.")
    if rol_dominio and rol_por_identificador and rol_dominio != rol_por_identificador:
        raise ValueError("El rol no coincide con el prefijo del identificador.")
    resultado = rol_dominio or rol_por_identificador
    if resultado is None:
        raise ValueError("Se requiere role/rol o un identificador RKY/FAM válido.")
    return resultado


def traducir_comando_entrada(payload: Mapping[str, Any]) -> tuple[str, str | None, IntencionAsistente]:
    """Traduce role, unique_id/carrier_id/caregiver_id e intención al dominio."""
    # unique_id prevalece en login; carrier_id/caregiver_id cubren los contratos históricos del resto de rutas.
    rol_externo = payload.get("role") or payload.get("rol")
    identificador = payload.get("unique_id")
    if identificador is None:
        identificador = payload.get("carrier_id") or payload.get("caregiver_id")
    rol_dominio = traducir_rol_externo(rol_externo, identificador)
    if payload.get("role") and payload.get("rol"):
        rol_alterno = traducir_rol_externo(payload["rol"], identificador)
        if rol_alterno != rol_dominio:
            raise ValueError("Los campos role y rol no coinciden.")
    # Se convierte el objeto de transporte a ParametroComando antes de invocar el caso de uso.
    parametros_entrada = payload.get("parametros") or {}
    if not isinstance(parametros_entrada, Mapping):
        raise ValueError("parametros debe ser un objeto JSON.")
    parametros = tuple(
        ParametroComando(str(nombre), valor)
        for nombre, valor in sorted(parametros_entrada.items())
    )
    intencion = IntencionAsistente(str(payload.get("intencion", "")), parametros)
    return rol_dominio, identificador, intencion


def traducir_resultado_comando(
    rol_dominio: str,
    identificador: str | None,
    intencion: IntencionAsistente,
    respuesta: RespuestaAccesible,
    evento: Any,
) -> dict[str, Any]:
    """Devuelve un DTO HTTP con nombres de transporte conocidos y evento sanitizado."""
    # La respuesta revierte el mapeo: rol español vuelve a role inglés y el actor a unique_id.
    resultado = {
        "role": _ROLES_DOMINIO_A_TRANSPORTE[rol_dominio],
        "recognized": respuesta.reconocida,
        "command": intencion.nombre,
        "message": respuesta.mensaje,
        "action": respuesta.accion,
        "event": {"type": evento.tipo},
    }
    if identificador is not None:
        resultado["unique_id"] = identificador
    if hasattr(evento, "motivo"):
        resultado["event"]["reason"] = evento.motivo
    return resultado


def traducir_rol_guia(rol: str) -> str:
    """Traduce el segmento /guides/{rol} desde carrier/caregiver o español."""
    return traducir_rol_externo(rol)


def traducir_guia_salida(rol_dominio: str, pasos: tuple[PasoGuiaAccesible, ...]) -> dict[str, Any]:
    """Convierte pasos de dominio al formato inglés ya habitual en respuestas HTTP."""
    # El lenguaje de dominio paso/título/instrucción se expresa como step/title/instruction en HTTP.
    return {
        "role": _ROLES_DOMINIO_A_TRANSPORTE[rol_dominio],
        "steps": [
            {"step": paso.numero, "title": paso.titulo, "instruction": paso.instruccion}
            for paso in pasos
        ],
    }


def traducir_aviso_entrada(payload: Mapping[str, Any]) -> tuple[str, str | None, str]:
    """Traduce carrier_id/caregiver_id/message a identificadores y mensaje españoles."""
    id_portadora = payload.get("carrier_id")
    id_cuidadora = payload.get("caregiver_id")
    mensaje = payload.get("message", "")
    # Invariante del límite: carrier_id siempre identifica a la Portadora que origina el aviso.
    if not isinstance(id_portadora, str) or not id_portadora.strip().upper().startswith("RKY-"):
        raise ValueError("carrier_id debe identificar una Portadora (RKY-XXXX).")
    if id_cuidadora is not None and (
        not isinstance(id_cuidadora, str) or not id_cuidadora.strip().upper().startswith("FAM-")
    ):
        raise ValueError("caregiver_id debe identificar una Cuidadora (FAM-XXXX).")
    if not isinstance(mensaje, str):
        raise ValueError("message debe ser texto.")
    return id_portadora, id_cuidadora, mensaje


def traducir_aviso_salida(
    id_portadora: str,
    id_cuidadora: str | None,
    registrado: bool,
    mensaje: str,
) -> dict[str, Any]:
    """Devuelve la confirmación al contrato externo carrier_id/caregiver_id."""
    # Los nombres españoles internos se convierten otra vez a carrier_id/caregiver_id/message.
    resultado = {
        "registered": registrado,
        "message": mensaje,
        "carrier_id": id_portadora,
    }
    if id_cuidadora is not None:
        resultado["caregiver_id"] = id_cuidadora
    return resultado
