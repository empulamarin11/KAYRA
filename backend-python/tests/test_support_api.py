"""Pruebas de /support/contacts (Integrante 5)."""
from __future__ import annotations

import asyncio

from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.infrastructure.persistence.database import Base
from app.infrastructure.persistence.models import CarrierModel
from app.interfaces.api.dependencies import get_db_session
from app.interfaces.api.support_router import router as support_router


@pytest.fixture
def api(tmp_path):
    """Compone sólo el router de contactos con una base SQLite temporal (sin main.py ni kayra.db)."""
    motor = create_async_engine(f"sqlite+aiosqlite:///{tmp_path / 'prueba.db'}", poolclass=NullPool)
    fabrica = async_sessionmaker(motor, expire_on_commit=False)

    async def preparar():
        async with motor.begin() as conexion:
            await conexion.run_sync(Base.metadata.create_all)
        async with fabrica() as sesion:
            for id_ in ("RKY-7429", "RKY-1111"):
                sesion.add(CarrierModel(unique_id=id_, full_name="Prueba", device_mac="AA:BB:CC:DD:EE:FF", phone_number="0990000000"))
            await sesion.commit()

    async def sesion_prueba():
        async with fabrica() as sesion:
            yield sesion

    asyncio.run(preparar())
    aplicacion = FastAPI()
    aplicacion.include_router(support_router)
    aplicacion.dependency_overrides[get_db_session] = sesion_prueba
    return TestClient(aplicacion)


URL = "/support/contacts/RKY-7429"
ANA = {"nombre": "Ana", "relacion": "Hermana", "telefono": "+593 99-123-4567"}


def test_lista_incluye_lineas_de_ayuda_oficiales(api):
    datos = api.get(URL).json()
    assert [linea["telefono"] for linea in datos["lineas_ayuda"]] == ["911", "171"]
    assert datos["contactos"] == []


def test_ciclo_completo_de_un_contacto(api):
    creado = api.post(URL, json=ANA)
    assert creado.status_code == 201
    contacto = creado.json()
    assert contacto["telefono"] == "+593991234567"

    editado = api.put(f"{URL}/{contacto['id']}", json={**ANA, "nombre": "Ana María"})
    assert editado.json() == {**contacto, "nombre": "Ana María"}
    assert api.get(URL).json()["contactos"] == [editado.json()]

    assert api.delete(f"{URL}/{contacto['id']}").json()["eliminado"] is True
    assert api.get(URL).json()["contactos"] == []
    assert api.delete(f"{URL}/{contacto['id']}").status_code == 404


def test_un_contacto_solo_se_gestiona_desde_su_portadora(api):
    contacto = api.post(URL, json=ANA).json()
    ajena = f"/support/contacts/RKY-1111/{contacto['id']}"
    assert api.put(ajena, json=ANA).status_code == 404
    assert api.delete(ajena).status_code == 404
    assert api.get("/support/contacts/RKY-1111").json()["contactos"] == []
    assert api.get(URL).json()["contactos"] == [contacto]


def test_telefono_repetido_y_limite(api):
    api.post(URL, json=ANA)
    assert api.post(URL, json={**ANA, "nombre": "Otra", "telefono": "+593991234567"}).status_code == 409
    for n in range(9):
        assert api.post(URL, json={**ANA, "telefono": f"09900000{n:02d}"}).status_code == 201
    assert api.post(URL, json={**ANA, "telefono": "0998887766"}).status_code == 409


@pytest.mark.parametrize("cambio", [{"nombre": " "}, {"relacion": ""}, {"telefono": "123"}, {"telefono": "09abc12345"}])
def test_datos_invalidos(api, cambio):
    assert api.post(URL, json={**ANA, **cambio}).status_code == 422


def test_portadora_inexistente(api):
    assert api.get("/support/contacts/RKY-0000").status_code == 404
    assert api.post("/support/contacts/RKY-0000", json=ANA).status_code == 404
