"""Fachada de compatibilidad que publica el agregado del dominio assistant."""

# Punto de importación de dominio sin lógica de aplicación ni dependencias externas.
from app.domain.assistant.lenguaje import AsistenteOkeyKayra

__all__ = ["AsistenteOkeyKayra"]
