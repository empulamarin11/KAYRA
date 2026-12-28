"""Círculo de cuidado: líneas de ayuda y contactos de apoyo (prefijo ``/support/contacts``).

El Integrante 1 lo registra en ``main.py`` con ``app.include_router(router)``.
"""
from __future__ import annotations

from contextlib import contextmanager
from dataclasses import asdict
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, StringConstraints
from sqlalchemy.ext.asyncio import AsyncSession

from app.application.use_cases.support_contacts_use_cases import (
    ContactoDuplicado,
    ContactoNoEncontrado,
    GestionarContactosApoyo,
    LimiteContactosAlcanzado,
    PortadoraSinRegistro,
)
from app.domain.identity.contactos_apoyo import LINEAS_AYUDA, ContactoApoyo
from app.infrastructure.persistence.support_contacts_sqlite import SqliteContactosApoyo
from app.interfaces.api.dependencies import get_db_session

router = APIRouter(prefix="/support/contacts", tags=["Identity · Círculo de cuidado"])


class ContactoApoyoRequest(BaseModel):
    nombre: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    relacion: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]
    telefono: Annotated[str, StringConstraints(strip_whitespace=True, min_length=7, max_length=30)]


def get_support_uc(sesion: AsyncSession = Depends(get_db_session)) -> GestionarContactosApoyo:
    return GestionarContactosApoyo(SqliteContactosApoyo(sesion))


def _contacto_a_json(contacto: ContactoApoyo) -> dict:
    return {
        "id": contacto.identificador,
        "nombre": contacto.nombre,
        "relacion": contacto.relacion,
        "telefono": contacto.telefono,
    }


@contextmanager
def _errores_http():
    try:
        yield
    except PortadoraSinRegistro as error:
        raise HTTPException(status_code=404, detail="Portadora no encontrada.") from error
    except ContactoNoEncontrado as error:
        raise HTTPException(status_code=404, detail="Contacto no encontrado.") from error
    except (LimiteContactosAlcanzado, ContactoDuplicado) as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@router.get("/{carrier_id}")
async def list_contacts(carrier_id: str, uc: GestionarContactosApoyo = Depends(get_support_uc)):
    with _errores_http():
        contactos = await uc.listar(carrier_id)
    return {
        "portadora_id": carrier_id,
        "lineas_ayuda": [asdict(linea) for linea in LINEAS_AYUDA],
        "contactos": [_contacto_a_json(c) for c in contactos],
    }


@router.post("/{carrier_id}", status_code=201)
async def create_contact(
    carrier_id: str, body: ContactoApoyoRequest, uc: GestionarContactosApoyo = Depends(get_support_uc)
):
    with _errores_http():
        return _contacto_a_json(await uc.crear(carrier_id, **body.model_dump()))


@router.put("/{carrier_id}/{contact_id}")
async def update_contact(
    carrier_id: str,
    contact_id: str,
    body: ContactoApoyoRequest,
    uc: GestionarContactosApoyo = Depends(get_support_uc),
):
    with _errores_http():
        return _contacto_a_json(await uc.actualizar(carrier_id, contact_id, **body.model_dump()))


@router.delete("/{carrier_id}/{contact_id}")
async def delete_contact(carrier_id: str, contact_id: str, uc: GestionarContactosApoyo = Depends(get_support_uc)):
    with _errores_http():
        await uc.eliminar(carrier_id, contact_id)
    return {"id": contact_id, "eliminado": True}
