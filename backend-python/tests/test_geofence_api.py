"""Pruebas de /safety/geofences (Integrante 5)."""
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
from app.interfaces.api.geofence_router import router as geofence_router
from app.interfaces.api.safety_experience_router import obtener_sesion_safety, router as rikuy_router


@pytest.fixture
def api(tmp_path):
    """Compone sólo los routers de geocercas con una base SQLite temporal (sin main.py ni kayra.db)."""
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
    aplicacion.include_router(geofence_router)
    aplicacion.include_router(rikuy_router)
    aplicacion.dependency_overrides[get_db_session] = sesion_prueba
    aplicacion.dependency_overrides[obtener_sesion_safety] = sesion_prueba
    return TestClient(aplicacion)


URL = "/safety/geofences/RKY-7429"
CASA = {"nombre": "Casa", "latitud": -0.1725, "longitud": -78.481, "radio_metros": 300, "nivel_riesgo": "segura"}
PUENTE = {"nombre": "Puente", "latitud": -0.1888, "longitud": -78.4925, "radio_metros": 200, "nivel_riesgo": "peligrosa"}


def guardar(api, *geocercas, url=URL):
    return api.put(url, json={"geocercas": list(geocercas)})


def test_portadora_sin_configuracion_devuelve_lista_vacia(api):
    assert api.get(URL).json() == {"portadora_id": "RKY-7429", "configurada": False, "geocercas": []}


def test_crea_edita_y_retira_en_un_solo_reemplazo(api):
    casa, puente = guardar(api, CASA, PUENTE).json()["geocercas"]
    assert casa["id"].startswith("GEO-") and casa["centro"]["latitud"] == -0.1725

    respuesta = guardar(api, {**CASA, "id": casa["id"], "nombre": "Casa nueva", "radio_metros": 500})
    assert respuesta.status_code == 200
    [editada] = api.get(URL).json()["geocercas"]
    assert (editada["id"], editada["nombre"], editada["radio_metros"]) == (casa["id"], "Casa nueva", 500)

    assert guardar(api).json()["geocercas"] == []
    assert api.get(URL).json() == {"portadora_id": "RKY-7429", "configurada": True, "geocercas": []}


def test_rikuy_lee_las_mismas_geocercas(api):
    guardar(api, PUENTE)
    assert api.get("/rikuy/geocercas/RKY-7429").json() == api.get(URL).json()["geocercas"]


def test_no_toca_las_geocercas_de_otra_portadora(api):
    otra = "/safety/geofences/RKY-1111"
    [ajena] = guardar(api, CASA, url=otra).json()["geocercas"]
    guardar(api, PUENTE)
    assert guardar(api, {**CASA, "id": ajena["id"]}).status_code == 409
    assert api.get(otra).json()["geocercas"] == [ajena]
    assert [g["nombre"] for g in api.get(URL).json()["geocercas"]] == ["Puente"]


def test_rechaza_identificador_retirado_o_repetido(api):
    [casa] = guardar(api, CASA).json()["geocercas"]
    repetida = {**CASA, "id": casa["id"]}
    assert guardar(api, repetida, repetida).status_code == 409
    guardar(api)
    assert guardar(api, repetida).status_code == 409


def test_portadora_inexistente(api):
    assert api.get("/safety/geofences/RKY-0000").status_code == 404
    assert guardar(api, CASA, url="/safety/geofences/RKY-0000").status_code == 404


@pytest.mark.parametrize(
    "cambio", [{"nombre": "  "}, {"latitud": 91}, {"longitud": -181}, {"radio_metros": 10}, {"nivel_riesgo": "otra"}]
)
def test_datos_invalidos_no_modifican_nada(api, cambio):
    guardar(api, CASA)
    assert guardar(api, {**PUENTE, **cambio}).status_code == 422
    assert [g["nombre"] for g in api.get(URL).json()["geocercas"]] == ["Casa"]
