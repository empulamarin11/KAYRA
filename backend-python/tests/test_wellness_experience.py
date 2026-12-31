"""Pruebas de /wellness-experience (Integrante 4)."""
from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient
import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.domain.wellness.experiencia import ActividadKawsay, calcular_retos
from app.infrastructure.persistence.database import Base
from app.infrastructure.persistence.models import CarrierModel, GamificationProfileModel
from app.interfaces.api.dependencies import get_db_session
from app.interfaces.api.gamification_router import router as gamification_router
from app.interfaces.api.wellness_experience_router import router as experience_router
from app.interfaces.api.wellness_router import router as wellness_router

URL = "/wellness-experience/RKY-7429"
CANJE = f"{URL}/coupons/helado-cine-2x1/redeem"


@pytest.fixture
def api(tmp_path):
    """Router nuevo junto a /wellness y /gamification, con una base temporal (sin main.py ni kayra.db)."""
    motor = create_async_engine(f"sqlite+aiosqlite:///{tmp_path / 'prueba.db'}", poolclass=NullPool)
    fabrica = async_sessionmaker(motor, expire_on_commit=False)

    async def preparar():
        async with motor.begin() as conexion:
            await conexion.run_sync(Base.metadata.create_all)
        async with fabrica() as sesion:
            for id_ in ("RKY-7429", "RKY-1111"):
                sesion.add(CarrierModel(unique_id=id_, full_name="Prueba", device_mac="AA:BB:CC:DD:EE:FF", phone_number="0990000000"))
                sesion.add(GamificationProfileModel(carrier_id=id_, calm_points=260, weekly_goal=300, streak_days=6))
            await sesion.commit()

    async def sesion_prueba():
        async with fabrica() as sesion:
            yield sesion

    asyncio.run(preparar())
    aplicacion = FastAPI()
    for router in (experience_router, wellness_router, gamification_router):
        aplicacion.include_router(router)
    aplicacion.dependency_overrides[get_db_session] = sesion_prueba
    return TestClient(aplicacion)


def retos(api) -> dict:
    return {r["id"]: r for r in api.get(URL).json()["retos"]}


def test_retos_empiezan_pendientes(api):
    actuales = retos(api)
    assert {id_: r["completado"] for id_, r in actuales.items()} == {"check-in": False, "respiracion": False, "cofre": False}
    assert (actuales["cofre"]["progreso"], actuales["cofre"]["meta"]) == (260, 300)


def test_retos_se_completan_con_los_endpoints_existentes(api):
    api.post("/wellness/checkin", json={"carrier_id": "RKY-7429", "emotion": "Tranquila"})
    assert retos(api)["check-in"]["completado"] is True
    assert retos(api)["respiracion"]["completado"] is False

    api.post("/gamification/RKY-7429/breathing-complete")
    actuales = retos(api)
    assert all(r["completado"] for r in actuales.values())
    assert actuales["cofre"]["progreso"] == 300


def test_cupon_se_entrega_al_abrir_el_cofre_y_se_usa_una_vez(api):
    assert api.get(URL).json()["cupones"][0]["disponible"] is False
    assert api.post(CANJE).status_code == 409

    api.post("/gamification/RKY-7429/breathing-complete")
    api.post("/gamification/RKY-7429/open-chest")
    puntos = api.get(URL).json()["puntos_calma"]
    assert api.get(URL).json()["cupones"][0]["disponible"] is True

    primero = api.post(CANJE)
    assert primero.status_code == 200
    assert primero.json()["usado"] is True
    assert api.post(CANJE).json() == primero.json()

    despues = api.get(URL).json()
    assert despues["cupones"] == [primero.json()]
    assert despues["puntos_calma"] == puntos


def test_el_cupon_es_de_cada_portadora(api):
    api.post("/gamification/RKY-7429/breathing-complete")
    api.post("/gamification/RKY-7429/open-chest")
    api.post(CANJE)
    assert api.get("/wellness-experience/RKY-1111").json()["cupones"][0]["usado"] is False


def test_errores(api):
    assert api.get("/wellness-experience/RKY-0000").status_code == 404
    assert api.post("/wellness-experience/RKY-0000/coupons/helado-cine-2x1/redeem").status_code == 404
    assert api.post(f"{URL}/coupons/no-existe/redeem").status_code == 404


@pytest.mark.parametrize(
    ("antes", "completado"),
    [(timedelta(hours=1), True), (timedelta(hours=23), False)],
)
def test_el_dia_se_cuenta_en_hora_de_ecuador(antes, completado):
    # 03:00 UTC del día 2 son las 22:00 del día 1 en Ecuador.
    ahora = datetime(2027, 1, 2, 3, tzinfo=timezone.utc)
    actividad = ActividadKawsay("RKY-7429", 0, 300, 0, False, ultimo_check_in=(ahora - antes).replace(tzinfo=None))
    assert calcular_retos(actividad, ahora)[0].completado is completado
