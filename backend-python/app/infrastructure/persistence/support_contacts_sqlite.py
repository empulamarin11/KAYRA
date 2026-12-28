"""Tabla y adaptador SQLite de los contactos de apoyo.

La tabla se registra en el ``Base`` del proyecto, así que ``init_db`` la crea en cuanto
``main.py`` importa el router de apoyo.
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, String, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Mapped, mapped_column

from app.application.use_cases.support_contacts_use_cases import RepositorioContactosApoyoPort
from app.domain.identity.contactos_apoyo import ContactoApoyo
from app.infrastructure.persistence.database import Base
from app.infrastructure.persistence.models import CarrierModel


class ContactoApoyoModel(Base):
    __tablename__ = "support_contacts"

    contacto_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    portadora_id: Mapped[str] = mapped_column(String(16), index=True)
    nombre: Mapped[str] = mapped_column(String(80))
    relacion: Mapped[str] = mapped_column(String(40))
    telefono: Mapped[str] = mapped_column(String(16))
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class SqliteContactosApoyo(RepositorioContactosApoyoPort):
    def __init__(self, sesion: AsyncSession) -> None:
        self.sesion = sesion

    async def existe_portadora(self, portadora_id: str) -> bool:
        return await self.sesion.get(CarrierModel, portadora_id) is not None

    async def listar(self, portadora_id: str) -> list[ContactoApoyo]:
        filas = await self.sesion.scalars(
            select(ContactoApoyoModel)
            .where(ContactoApoyoModel.portadora_id == portadora_id)
            .order_by(ContactoApoyoModel.creado_en, ContactoApoyoModel.contacto_id)
        )
        return [ContactoApoyo(f.contacto_id, f.portadora_id, f.nombre, f.relacion, f.telefono) for f in filas]

    async def guardar(self, contacto: ContactoApoyo) -> None:
        fila = await self.sesion.get(ContactoApoyoModel, contacto.identificador)
        if fila is None:
            fila = ContactoApoyoModel(contacto_id=contacto.identificador, portadora_id=contacto.portadora_id)
            self.sesion.add(fila)
        fila.nombre = contacto.nombre
        fila.relacion = contacto.relacion
        fila.telefono = contacto.telefono
        await self.sesion.commit()

    async def eliminar(self, contacto: ContactoApoyo) -> None:
        fila = await self.sesion.get(ContactoApoyoModel, contacto.identificador)
        if fila is not None:
            await self.sesion.delete(fila)
            await self.sesion.commit()
