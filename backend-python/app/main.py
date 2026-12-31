from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.infrastructure.persistence.database import init_db
from app.infrastructure.persistence.seed import seed_initial_data
from app.interfaces.api.auth_router import router as auth_router
from app.interfaces.api.gamification_router import router as gamification_router
from app.interfaces.api.sync_router import router as sync_router
from app.interfaces.api.telemetry_router import router as telemetry_router
from app.interfaces.api.wellness_router import router as wellness_router
from app.interfaces.api.ws_router import router as ws_router
from app.interfaces.api.voice_companion_router import router as voice_companion_router
from app.interfaces.api.linking_router import linking_router

@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    await seed_initial_data()
    yield


app = FastAPI(
    title="KAYRA · Protección Física (RIKUY) & Bienestar Conductual (KAWSAY)",
    version="1.0.0",
    description="Backend Hexagonal + DDD para monitoreo IoT, línea base KAWSAY con NumPy y sincronización familiar.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(telemetry_router)
app.include_router(sync_router)
app.include_router(wellness_router)
app.include_router(gamification_router)
app.include_router(ws_router)
app.include_router(voice_companion_router)
app.include_router(linking_router)

@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "ok",
        "service": "kayra-backend",
        "architecture": "hexagonal-ddd",
        "database": "sqlite-aiosqlite",
    }
