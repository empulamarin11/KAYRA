"""Puertos de salida del contexto assistant, propiedad de la capa de aplicación."""

# La aplicación define estas fronteras abstractas; infraestructura aporta adaptadores concretos.
from abc import ABC, abstractmethod

from app.domain.assistant.lenguaje import ComandoAccesibleInterpretado, ComandoRechazado


class AssistantAuditPort(ABC):
    """Puerto abstracto para auditar eventos del asistente sin acoplarse a un destino."""

    @abstractmethod
    def registrar(self, evento: ComandoAccesibleInterpretado | ComandoRechazado) -> None:
        """Registra el evento de dominio sanitizado generado por el agregado."""
        raise NotImplementedError


class CircleSupportNotifierPort(ABC):
    """Puerto abstracto para registrar avisos dentro de la red de apoyo del círculo."""

    @abstractmethod
    def registrar_aviso(
        self,
        id_portadora: str,
        id_cuidadora: str | None,
        mensaje: str,
    ) -> None:
        """Solicita el registro del aviso; no promete SMS ni entrega por operadora."""
        raise NotImplementedError
