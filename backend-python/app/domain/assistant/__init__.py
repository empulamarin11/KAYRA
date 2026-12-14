"""Contexto assistant: lenguaje, invariantes y eventos puros del asistente accesible."""

# Este paquete publica únicamente conceptos de dominio, nunca contratos de infraestructura.
from app.domain.assistant.lenguaje import (
    AsistenteOkeyKayra,
    ComandoAccesibleInterpretado,
    ComandoRechazado,
    IntencionAsistente,
    ParametroComando,
    PasoGuiaAccesible,
    RespuestaAccesible,
    RolAsistente,
)

__all__ = [
    "AsistenteOkeyKayra",
    "ComandoAccesibleInterpretado",
    "ComandoRechazado",
    "IntencionAsistente",
    "ParametroComando",
    "PasoGuiaAccesible",
    "RespuestaAccesible",
    "RolAsistente",
]
