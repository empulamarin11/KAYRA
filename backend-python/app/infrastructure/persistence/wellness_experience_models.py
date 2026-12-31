"""Tabla propia de la experiencia Kawsay (prefijo ``kawsay_``).

Se registra en el ``Base`` del proyecto: ``init_db`` la crea en cuanto ``main.py`` importa el router.
"""
from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.persistence.database import Base


class CuponUsadoModel(Base):
    __tablename__ = "kawsay_cupones_usados"

    portadora_id: Mapped[str] = mapped_column(String(16), primary_key=True)
    cupon_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    usado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True))
