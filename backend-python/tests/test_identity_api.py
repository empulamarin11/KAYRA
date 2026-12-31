"""Pruebas de /identity (Integrante 1): tema visual y círculo familiar de la pantalla A4."""
from __future__ import annotations

import asyncio
import json

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.domain.identity.preferencias import PreferenciaVisual, validar_tema
from app.infrastructure.persistence import identity_preferences_sqlite  # noqa: F401  (registra la tabla)
from app.infrastructure.persistence.database import Base
from app.infrastructure.persistence.models import CaregiverModel, CarrierModel
from app.interfaces.api.dependencies import get_db_session
from app.interfaces.api.identity_router import router as identity_router


@pytest.fixture
def api(tmp_path):
    """Compone solo el router de identidad con una base SQLite temporal."""
    motor = create_async_engine(f"sqlite+aiosqlite:///{tmp_path / 'identidad.db'}", poolclass=NullPool)
    fabrica = async_sessionmaker(motor, expire_on_commit=False)

    async def preparar():
        async with motor.begin() as conexion:
            await conexion.run_sync(Base.metadata.create_all)
        async with fabrica() as sesion:
            sesion.add(CarrierModel(
                unique_id="RKY-7429", full_name="Camila", device_mac="AA:BB:CC:DD:EE:FF",
                phone_number="0990000000", paired_caregiver_id="FAM-3018",
            ))
            sesion.add(CaregiverModel(
                unique_id="FAM-3018", full_name="Mamá Elena", relationship="Madre",
                phone_number="0991111111", paired_carrier_ids_json=json.dumps(["RKY-7429"]),
            ))
            await sesion.commit()

    async def sesion_prueba():
        async with fabrica() as sesion:
            yield sesion

    asyncio.run(preparar())
    aplicacion = FastAPI()
    aplicacion.include_router(identity_router)
    aplicacion.dependency_overrides[get_db_session] = sesion_prueba
    return TestClient(aplicacion)


def test_tema_por_defecto_es_calma_andina(api):
    respuesta = api.get("/identity/preferences/RKY-7429")
    assert respuesta.status_code == 200
    assert respuesta.json()["theme"] == "Calma Andina"


def test_guardar_tema_con_tema_en_espanol(api):
    respuesta = api.put("/identity/preferences/RKY-7429", json={"tema": "Atardecer Cálido"})
    assert respuesta.status_code == 200
    assert api.get("/identity/preferences/RKY-7429").json()["tema"] == "Atardecer Cálido"


def test_guardar_tema_con_theme_de_la_acl(api):
    respuesta = api.put("/identity/preferences/FAM-3018", json={"theme": "Cielo Estelar"})
    assert respuesta.status_code == 200
    assert api.get("/identity/preferences/FAM-3018").json()["theme"] == "Cielo Estelar"


def test_tema_invalido_responde_422(api):
    assert api.put("/identity/preferences/RKY-7429", json={"tema": "Neón"}).status_code == 422
    assert api.put("/identity/preferences/RKY-7429", json={}).status_code == 422


def test_id_desconocido_o_mal_formado(api):
    assert api.get("/identity/preferences/RKY-0001").status_code == 404
    assert api.get("/identity/preferences/HOLA").status_code == 422


def test_circulo_desde_la_portadora(api):
    datos = api.get("/identity/circle/RKY-7429").json()
    assert datos["carrier"] == {"unique_id": "RKY-7429", "full_name": "Camila"}
    assert datos["caregiver"]["unique_id"] == "FAM-3018"
    assert datos["caregiver"]["relationship"] == "Madre"


def test_circulo_desde_la_cuidadora(api):
    datos = api.get("/identity/circle/fam-3018").json()
    assert datos["caregiver_id"] == "FAM-3018"
    assert datos["carrier_id"] == "RKY-7429"
    assert datos["linked_carrier_ids"] == ["RKY-7429"]


def test_circulo_de_id_inexistente(api):
    assert api.get("/identity/circle/FAM-9999").status_code == 404


def test_dominio_rechaza_temas_fuera_de_la_lista():
    with pytest.raises(ValueError):
        validar_tema("Rojo")
    assert PreferenciaVisual("rky-7429", "Bosque Sereno").identificador == "RKY-7429"
