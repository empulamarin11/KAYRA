from __future__ import annotations

from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

DB_PATH = Path(__file__).resolve().parents[3] / "kayra.db"
DATABASE_URL = f"sqlite+aiosqlite:///{DB_PATH.as_posix()}"

engine = create_async_engine(DATABASE_URL, echo=False, future=True)
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def init_db() -> None:
    # Registra todas las tablas en Base antes de crearlas (no depende del orden de imports de main.py).
    from app.infrastructure.persistence import (  # noqa: F401
        identity_preferences_sqlite,
        models,
        safety_experience_models,
        support_contacts_sqlite,
        wellness_experience_models,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
