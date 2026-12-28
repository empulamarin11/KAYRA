"""Casos de uso del Círculo de cuidado: contactos de apoyo de una Portadora."""
from __future__ import annotations

from abc import ABC, abstractmethod
import uuid

from app.domain.identity.contactos_apoyo import ContactoApoyo

MAXIMO_CONTACTOS = 10


class PortadoraSinRegistro(LookupError):
    """La Portadora indicada no está registrada."""


class ContactoNoEncontrado(LookupError):
    """El contacto no existe o pertenece a otra Portadora."""


class LimiteContactosAlcanzado(ValueError):
    """La Portadora ya tiene el máximo de contactos permitido."""


class ContactoDuplicado(ValueError):
    """Ya hay un contacto con el mismo teléfono."""


class RepositorioContactosApoyoPort(ABC):
    @abstractmethod
    async def existe_portadora(self, portadora_id: str) -> bool: ...

    @abstractmethod
    async def listar(self, portadora_id: str) -> list[ContactoApoyo]: ...

    @abstractmethod
    async def guardar(self, contacto: ContactoApoyo) -> None: ...

    @abstractmethod
    async def eliminar(self, contacto: ContactoApoyo) -> None: ...


class GestionarContactosApoyo:
    def __init__(self, repositorio: RepositorioContactosApoyoPort) -> None:
        self.repositorio = repositorio

    async def listar(self, portadora_id: str) -> list[ContactoApoyo]:
        if not await self.repositorio.existe_portadora(portadora_id):
            raise PortadoraSinRegistro(portadora_id)
        return await self.repositorio.listar(portadora_id)

    async def crear(self, portadora_id: str, *, nombre: str, relacion: str, telefono: str) -> ContactoApoyo:
        actuales = await self.listar(portadora_id)
        if len(actuales) >= MAXIMO_CONTACTOS:
            raise LimiteContactosAlcanzado(f"Puedes registrar hasta {MAXIMO_CONTACTOS} contactos.")
        contacto = ContactoApoyo(f"CON-{uuid.uuid4().hex[:8].upper()}", portadora_id, nombre, relacion, telefono)
        self._exigir_telefono_libre(contacto, actuales)
        await self.repositorio.guardar(contacto)
        return contacto

    async def actualizar(
        self, portadora_id: str, contacto_id: str, *, nombre: str, relacion: str, telefono: str
    ) -> ContactoApoyo:
        actuales = await self.listar(portadora_id)
        self._buscar(actuales, contacto_id)
        contacto = ContactoApoyo(contacto_id, portadora_id, nombre, relacion, telefono)
        self._exigir_telefono_libre(contacto, actuales)
        await self.repositorio.guardar(contacto)
        return contacto

    async def eliminar(self, portadora_id: str, contacto_id: str) -> None:
        await self.repositorio.eliminar(self._buscar(await self.listar(portadora_id), contacto_id))

    @staticmethod
    def _buscar(contactos: list[ContactoApoyo], contacto_id: str) -> ContactoApoyo:
        for contacto in contactos:
            if contacto.identificador == contacto_id:
                return contacto
        raise ContactoNoEncontrado(contacto_id)

    @staticmethod
    def _exigir_telefono_libre(contacto: ContactoApoyo, actuales: list[ContactoApoyo]) -> None:
        if any(c.telefono == contacto.telefono and c.identificador != contacto.identificador for c in actuales):
            raise ContactoDuplicado("Ya registraste un contacto con ese teléfono.")
