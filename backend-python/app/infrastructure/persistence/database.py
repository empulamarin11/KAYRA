from __future__ import annotations

import os
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

BASE_DIR = Path(__file__).resolve().parents[3]
ENV_FILE = BASE_DIR / ".env"

if ENV_FILE.exists():
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def _build_database_url() -> str:
    raw_url = os.getenv("DATABASE_URL", "").strip()
    if not raw_url:
        db_path = BASE_DIR / "kayra.db"
        return f"sqlite+aiosqlite:///{db_path.as_posix()}"

    if raw_url.startswith("postgres://"):
        raw_url = "postgresql://" + raw_url[len("postgres://") :]

    if raw_url.startswith("postgresql://") and "+asyncpg" not in raw_url:
        raw_url = "postgresql+asyncpg://" + raw_url[len("postgresql://") :]

    parsed = urlparse(raw_url)
    if parsed.scheme.startswith("postgresql+asyncpg"):
        query = dict(parse_qsl(parsed.query))
        query.pop("sslmode", None)
        query.setdefault("ssl", "require")
        parsed = parsed._replace(query=urlencode(query))
        raw_url = urlunparse(parsed)

    return raw_url


DATABASE_URL = _build_database_url()
IS_SQLITE = DATABASE_URL.startswith("sqlite")

engine_kwargs: dict = {"echo": False, "future": True}
if not IS_SQLITE:
    engine_kwargs["pool_pre_ping"] = True

engine = create_async_engine(DATABASE_URL, **engine_kwargs)
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def init_db() -> None:
    from app.infrastructure.persistence import models  # noqa: F401

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)