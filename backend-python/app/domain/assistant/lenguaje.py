"""Modelo táctico de accesibilidad del asistente Okey Kayra."""
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class ComandoAccesible:
    intencion: str
    parametros: tuple[tuple[str, Any], ...] = ()

    def __post_init__(self) -> None:
        permitidas = {"AYUDA", "SOLICITAR_CUIDADO", "COMPARTIR_UBICACION", "INICIAR_RESPIRACION", "LLAMAR_EMERGENCIAS"}
        normalizada = self.intencion.strip().upper()
        if normalizada not in permitidas:
            raise ValueError("ComandoAccesible no reconocido.")
        object.__setattr__(self, "intencion", normalizada)
        if isinstance(self.parametros, dict):
            object.__setattr__(self, "parametros", tuple(sorted(self.parametros.items())))


class AsistenteOkeyKayra:
    _acciones = {
        "AYUDA": "mostrarAyuda",
        "SOLICITAR_CUIDADO": "crearSolicitudCuidado",
        "COMPARTIR_UBICACION": "compartirUbicacion",
        "INICIAR_RESPIRACION": "iniciarRutinaRespiracion",
        "LLAMAR_EMERGENCIAS": "activarLlamadaEmergencia",
    }

    @classmethod
    def interpretar(cls, comando: ComandoAccesible) -> dict[str, Any]:
        return {"reconocido": True, "accion": cls._acciones[comando.intencion], "parametros": dict(comando.parametros)}


def crear_comando_accesible(intencion: str, parametros: dict[str, Any] | None = None) -> ComandoAccesible:
    return ComandoAccesible(intencion, tuple(sorted((parametros or {}).items())))
