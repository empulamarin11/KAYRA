"""Lenguaje ubicuo puro del contexto de accesibilidad del Asistente Okey Kayra.

Este módulo representa la capa de dominio: expresa reglas y conceptos españoles,
usa únicamente la biblioteca estándar y no depende de HTTP, persistencia ni UI.
"""

# Esta capa de dominio protege invariantes del asistente y no importa adaptadores externos.
from dataclasses import dataclass
from enum import Enum
from typing import Any, Mapping


class RolAsistente(str, Enum):
    """Roles del lenguaje de dominio, distintos de los valores ingleses de transporte."""

    PORTADORA = "Portadora"
    CUIDADORA = "Cuidadora"


def _inmutabilizar(valor: Any) -> Any:
    """Copia estructuras de parámetros a tuplas para impedir mutaciones indirectas."""
    # La ACL entrega parámetros externos aquí; se copian para que no muten el dominio después.
    if isinstance(valor, Mapping):
        return tuple(sorted((str(clave), _inmutabilizar(elemento)) for clave, elemento in valor.items()))
    if isinstance(valor, (list, tuple)):
        return tuple(_inmutabilizar(elemento) for elemento in valor)
    if isinstance(valor, (str, int, float, bool, type(None))):
        return valor
    raise ValueError("Los parámetros del comando deben contener datos simples.")


@dataclass(frozen=True)
class ParametroComando:
    """Value Object inmutable que representa un parámetro sin acoplarse al JSON."""

    nombre: str
    valor: Any

    def __post_init__(self) -> None:
        """Protege el invariante de que el nombre exista y el valor sea inmutable."""
        nombre_normalizado = self.nombre.strip()
        # Invariante: cada parámetro tiene una clave útil para evitar datos anónimos.
        if not nombre_normalizado:
            raise ValueError("ParametroComando requiere un nombre no vacío.")
        object.__setattr__(self, "nombre", nombre_normalizado)
        object.__setattr__(self, "valor", _inmutabilizar(self.valor))


@dataclass(frozen=True)
class IntencionAsistente:
    """Value Object de una intención reconocible y sus parámetros ya aislados."""

    nombre: str
    parametros: tuple[ParametroComando, ...] = ()

    def __post_init__(self) -> None:
        """Normaliza el nombre, sin validar permisos que pertenecen al agregado."""
        nombre_normalizado = self.nombre.strip().upper()
        # Invariante: una intención siempre tiene nombre; su permiso lo decide el agregado.
        if not nombre_normalizado:
            raise ValueError("IntencionAsistente requiere un nombre no vacío.")
        object.__setattr__(self, "nombre", nombre_normalizado)
        if isinstance(self.parametros, Mapping):
            parametros = tuple(
                ParametroComando(str(nombre), valor)
                for nombre, valor in sorted(self.parametros.items())
            )
        else:
            parametros = tuple(self.parametros)
        # Invariante: la intención contiene exclusivamente Value Objects del mismo lenguaje.
        if not all(isinstance(parametro, ParametroComando) for parametro in parametros):
            raise ValueError("IntencionAsistente solo acepta ParametroComando.")
        object.__setattr__(self, "parametros", parametros)


@dataclass(frozen=True)
class RespuestaAccesible:
    """Value Object de salida accesible, independiente de cualquier formato HTTP."""

    mensaje: str
    reconocida: bool
    accion: str | None = None

    def __post_init__(self) -> None:
        """Evita respuestas vacías y acciones vacías que una UI no podría presentar."""
        # Invariante: nunca se devuelve una respuesta inaccesible por falta de texto.
        if not self.mensaje.strip():
            raise ValueError("RespuestaAccesible requiere un mensaje comprensible.")
        # Una acción opcional presente debe poder ser identificada por la aplicación cliente.
        if self.accion is not None and not self.accion.strip():
            raise ValueError("La acción accesible, si existe, no puede estar vacía.")


@dataclass(frozen=True)
class PasoGuiaAccesible:
    """Value Object de un paso secuencial, breve y presentable con tecnologías de apoyo."""

    numero: int
    titulo: str
    instruccion: str

    def __post_init__(self) -> None:
        """Protege el orden positivo y el contenido útil de cada instrucción."""
        # Invariante: los pasos comienzan en uno para que una guía sea secuencial.
        if self.numero < 1:
            raise ValueError("El número del paso debe ser positivo.")
        # Invariante: tecnologías de apoyo necesitan tanto un título como una instrucción.
        if not self.titulo.strip() or not self.instruccion.strip():
            raise ValueError("Cada paso requiere título e instrucción.")


@dataclass(frozen=True)
class ComandoAccesibleInterpretado:
    """Evento de dominio que registra una interpretación sin identidad ni parámetros."""

    rol: RolAsistente
    intencion: str
    tipo: str = "ComandoAccesibleInterpretado"


@dataclass(frozen=True)
class ComandoRechazado:
    """Evento de dominio de rechazo que omite IDs y valores potencialmente sensibles."""

    rol: RolAsistente
    intencion: str
    motivo: str
    tipo: str = "ComandoRechazado"


class AsistenteOkeyKayra:
    """Agregado raíz que autoriza solo el catálogo cerrado de cada rol."""

    _comandos_por_rol = {
        RolAsistente.PORTADORA: frozenset(
            {
                "VOLVER_A_CASA",
                "NECESITO_CALMA",
                "AVISAR_CIRCULO",
                "MODO_SILENCIOSO",
                "ENVIAR_ABRAZO",
                "ENVIAR_BESO",
            }
        ),
        RolAsistente.CUIDADORA: frozenset(
            {
                "VER_UBICACION",
                "ENVIAR_ABRAZO",
                "ENVIAR_BESO",
                "REVISAR_SOLICITUDES",
                "SOLICITAR_LLAMADA",
            }
        ),
    }

    def __init__(self, rol: RolAsistente | str) -> None:
        """Crea la raíz del agregado con un rol del vocabulario español permitido."""
        # Solo el vocabulario de dominio español llega al agregado; carrier/caregiver se traducen antes.
        try:
            self.rol = rol if isinstance(rol, RolAsistente) else RolAsistente(rol)
        except ValueError as exc:
            raise ValueError("El rol del asistente no es válido.") from exc

    def interpretar(
        self, intencion: IntencionAsistente
    ) -> tuple[ComandoAccesibleInterpretado | ComandoRechazado, RespuestaAccesible]:
        """Aplica el catálogo cerrado y devuelve evento y respuesta sin datos personales."""
        if not isinstance(intencion, IntencionAsistente):
            raise TypeError("El agregado requiere una IntencionAsistente.")
        comando = intencion.nombre
        permitidos = self._comandos_por_rol[self.rol]
        # El catálogo global separa una intención desconocida de otra asignada al rol contrario.
        if comando not in self._comandos_por_rol[RolAsistente.PORTADORA] | self._comandos_por_rol[RolAsistente.CUIDADORA]:
            evento = ComandoRechazado(self.rol, comando, "comando_desconocido")
            return evento, RespuestaAccesible("El comando no está disponible.", False)
        if comando not in permitidos:
            evento = ComandoRechazado(self.rol, comando, "rol_sin_permiso")
            return evento, RespuestaAccesible("Tu rol no tiene permiso para este comando.", False)
        evento = ComandoAccesibleInterpretado(self.rol, comando)
        return evento, RespuestaAccesible("Comando accesible reconocido.", True, comando)

    @classmethod
    def obtener_guia(cls, rol: RolAsistente | str) -> tuple[PasoGuiaAccesible, ...]:
        """Entrega una guía local de uso, con pasos breves y distintos para cada rol."""
        agregado = cls(rol)
        if agregado.rol is RolAsistente.PORTADORA:
            pasos = (
                PasoGuiaAccesible(1, "Di lo que necesitas", "Usa uno de los comandos accesibles disponibles."),
                PasoGuiaAccesible(2, "Confirma la acción", "Escucha o lee la respuesta antes de continuar."),
                PasoGuiaAccesible(3, "Pide apoyo", "Elige Avisar círculo si necesitas contactar tu red de apoyo."),
            )
        else:
            pasos = (
                PasoGuiaAccesible(1, "Revisa las solicitudes", "Consulta los avisos pendientes de la Portadora."),
                PasoGuiaAccesible(2, "Elige una acción permitida", "Puedes revisar ubicación o enviar un abrazo."),
                PasoGuiaAccesible(3, "Confirma el contacto", "Solicita una llamada cuando haga falta conversar."),
            )
        return pasos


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
