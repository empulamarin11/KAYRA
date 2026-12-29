"""LOPDP (Integrante 1): sin consentimiento expreso ningún permiso aparece como otorgado."""
from __future__ import annotations

import asyncio

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.infrastructure.persistence.database import Base
from app.interfaces.api.dependencies import get_db_session
from app.interfaces.api.schemas import RegisterRequest
from app.interfaces.api.sync_router import router as sync_router


def _api(tmp_path) -> TestClient:
    motor = create_async_engine(f"sqlite+aiosqlite:///{tmp_path / 'lopdp.db'}", poolclass=NullPool)
    fabrica = async_sessionmaker(motor, expire_on_commit=False)

    async def preparar():
        async with motor.begin() as conexion:
            await conexion.run_sync(Base.metadata.create_all)

    async def sesion_prueba():
        async with fabrica() as sesion:
            yield sesion

    asyncio.run(preparar())
    aplicacion = FastAPI()
    aplicacion.include_router(sync_router)
    aplicacion.dependency_overrides[get_db_session] = sesion_prueba
    return TestClient(aplicacion)


def test_snapshot_sin_registro_no_presume_permisos(tmp_path):
    consentimiento = _api(tmp_path).get("/sync/snapshot/RKY-0001").json()["consent"]
    assert consentimiento["share_realtime_location"] is False
    assert consentimiento["share_biometrics_and_kawsay"] is False
    assert consentimiento["is_active"] is False


def test_registro_sin_permisos_los_deja_apagados():
    datos = RegisterRequest(full_name="Sofía Andrade", role="carrier")
    assert datos.share_realtime_location is False
    assert datos.share_biometrics_and_kawsay is False
