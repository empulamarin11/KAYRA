"""Contactos del Círculo de cuidado y líneas de ayuda oficiales (contexto identity)."""
from __future__ import annotations

from dataclasses import dataclass
import re

_TELEFONO = re.compile(r"\+?\d{7,15}")


def normalizar_telefono(valor: str) -> str:
    """Quita separadores habituales y exige entre 7 y 15 dígitos, con ``+`` opcional."""
    telefono = re.sub(r"[\s().-]", "", valor)
    if not _TELEFONO.fullmatch(telefono):
        raise ValueError("El teléfono debe tener entre 7 y 15 dígitos.")
    return telefono


@dataclass(frozen=True)
class ContactoApoyo:
    identificador: str
    portadora_id: str
    nombre: str
    relacion: str
    telefono: str

    def __post_init__(self) -> None:
        nombre, relacion = self.nombre.strip(), self.relacion.strip()
        if not self.identificador or not self.portadora_id or not nombre or not relacion:
            raise ValueError("ContactoApoyo requiere identidad, Portadora, nombre y relación.")
        object.__setattr__(self, "nombre", nombre)
        object.__setattr__(self, "relacion", relacion)
        object.__setattr__(self, "telefono", normalizar_telefono(self.telefono))


@dataclass(frozen=True)
class LineaAyuda:
    codigo: str
    nombre: str
    telefono: str
    descripcion: str


LINEAS_AYUDA = (
    LineaAyuda("ecu911", "ECU 911", "911", "Emergencias"),
    LineaAyuda("linea171", "Línea 171 · Opción 6", "171", "Apoyo psicológico del Ministerio de Salud Pública"),
)
