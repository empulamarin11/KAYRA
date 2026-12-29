"""Preferencias visuales de una identidad KAYRA (pantalla A4 · Mi ID y privacidad).

El tema visual es una preferencia personal de la Portadora (RKY) o de la Cuidadora (FAM).
Los nombres son los mismos del frontend (``TEMAS_VISUALES`` en ``valueObjects.js``).
"""
from __future__ import annotations

import re
from dataclasses import dataclass

TEMAS_VISUALES: tuple[str, ...] = (
    "Calma Andina",
    "Atardecer Cálido",
    "Bosque Sereno",
    "Cielo Estelar",
)
TEMA_POR_DEFECTO = TEMAS_VISUALES[0]

_PATRON_IDENTIFICADOR = re.compile(r"^(RKY|FAM)-\d{4}$")


def validar_identificador(valor: str) -> str:
    """Normaliza y valida un ID de vínculo (``RKY-0000`` o ``FAM-0000``)."""
    identificador = (valor or "").strip().upper()
    if not _PATRON_IDENTIFICADOR.match(identificador):
        raise ValueError("El ID debe tener el formato RKY-0000 o FAM-0000.")
    return identificador


def validar_tema(valor: str) -> str:
    """Devuelve el tema si es uno de los cuatro permitidos; si no, lanza ``ValueError``."""
    tema = (valor or "").strip()
    if tema not in TEMAS_VISUALES:
        raise ValueError(f"Tema no válido. Usa uno de: {', '.join(TEMAS_VISUALES)}.")
    return tema


@dataclass(frozen=True)
class PreferenciaVisual:
    """Tema visual elegido por una identidad."""

    identificador: str
    tema: str = TEMA_POR_DEFECTO

    def __post_init__(self) -> None:
        object.__setattr__(self, "identificador", validar_identificador(self.identificador))
        object.__setattr__(self, "tema", validar_tema(self.tema))
