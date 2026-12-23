"""Tablas SQLAlchemy propias de safety / Rikuy (prefijo ``rikuy_``).

Son nuevas y no modifican ``models.py`` ni ``database.py``. Se registran en el mismo
``Base`` del proyecto, así que ``init_db`` las crea en cuanto este módulo se importa
(lo hace el router de safety antes del arranque).
"""
from __future__ import annotations

from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.persistence.database import Base


class CapsulaRikuyModel(Base):
    """Estado persistido del agregado CapsulaIoT y su WatchdogContinuidad."""

    __tablename__ = "rikuy_capsulas"

    capsula_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    portadora_id: Mapped[str] = mapped_column(String(32), index=True)
    umbral_watchdog_segundos: Mapped[int] = mapped_column(Integer, default=60)
    estado_continuidad: Mapped[str] = mapped_column(String(20), default="sin_latidos")
    ultimo_latido_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ultima_latitud: Mapped[float | None] = mapped_column(Float, nullable=True)
    ultima_longitud: Mapped[float | None] = mapped_column(Float, nullable=True)
    ultimo_origen_ubicacion: Mapped[str | None] = mapped_column(String(30), nullable=True)
    ultima_telemetria: Mapped[dict | None] = mapped_column(JSON, nullable=True)


class LecturaProcesadaModel(Base):
    """Identificadores de lecturas ya procesadas: garantiza la idempotencia de reenvíos."""

    __tablename__ = "rikuy_lecturas_procesadas"

    lectura_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    capsula_id: Mapped[str] = mapped_column(ForeignKey("rikuy_capsulas.capsula_id"), index=True)
    registrada_en: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class AlertaRikuyModel(Base):
    __tablename__ = "rikuy_alertas"

    alerta_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    capsula_id: Mapped[str] = mapped_column(ForeignKey("rikuy_capsulas.capsula_id"), index=True)
    portadora_id: Mapped[str] = mapped_column(String(32))
    tipo: Mapped[str] = mapped_column(String(20))
    severidad: Mapped[str] = mapped_column(String(20))
    estado: Mapped[str] = mapped_column(String(20), index=True)
    clave_deduplicacion: Mapped[str] = mapped_column(String(120), index=True)
    creada_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    latitud: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitud: Mapped[float | None] = mapped_column(Float, nullable=True)
    origen_ubicacion: Mapped[str | None] = mapped_column(String(30), nullable=True)


class GeocercaRikuyModel(Base):
    __tablename__ = "rikuy_geocercas"

    geocerca_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    portadora_id: Mapped[str] = mapped_column(String(32), index=True)
    nombre: Mapped[str] = mapped_column(String(80))
    latitud: Mapped[float] = mapped_column(Float)
    longitud: Mapped[float] = mapped_column(Float)
    radio_metros: Mapped[float] = mapped_column(Float)
    nivel_riesgo: Mapped[str] = mapped_column(String(20))
    activa: Mapped[bool] = mapped_column(Boolean, default=True)


class EnvioGestoModel(Base):
    __tablename__ = "rikuy_gestos"

    envio_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    gesto: Mapped[str] = mapped_column(String(20))
    remitente_id: Mapped[str] = mapped_column(String(32))
    destinatario_id: Mapped[str] = mapped_column(String(32), index=True)
    estado: Mapped[str] = mapped_column(String(20), index=True)
    solicitado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    confirmado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    motivo_fallo: Mapped[str] = mapped_column(String(200), default="")


class EventoOutboxModel(Base):
    """Bandeja de salida: los eventos se guardan en la misma transacción que el cambio."""

    __tablename__ = "rikuy_outbox"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tipo: Mapped[str] = mapped_column(String(60), index=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    capsula_id: Mapped[str] = mapped_column(String(32), index=True)
    carga: Mapped[str] = mapped_column(Text)
    ocurrido_en: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    publicado: Mapped[bool] = mapped_column(Boolean, default=False, index=True)