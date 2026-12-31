from __future__ import annotations

import os
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.pool import NullPool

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
    engine_kwargs["poolclass"] = NullPool
    engine_kwargs["connect_args"] = {
        "statement_cache_size": 0,
    }

engine = create_async_engine(DATABASE_URL, **engine_kwargs)
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def init_db() -> None:

    from sqlalchemy import text
    from app.infrastructure.persistence import models  # noqa: F401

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
        if not IS_SQLITE:
            try:
                await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
                await conn.execute(text("""
                                        ALTER TABLE voice_sessions
                                            ADD COLUMN IF NOT EXISTS embedding vector(1536)
                                        """))
                await conn.execute(text("""
                                        CREATE OR REPLACE FUNCTION match_voice_relapses(
                        p_user_id text,
                        p_query_embedding vector(1536),
                        p_days_lookback int DEFAULT 45,
                        p_match_count int DEFAULT 5
                    )
                    RETURNS TABLE (
                        id text,
                        occurred_at timestamptz,
                        transcript text,
                        detected_mood text,
                        risk_level text,
                        similarity float
                    )
                    LANGUAGE sql
                    STABLE
                    AS $$
                                        SELECT
                                            vs.id,
                                            vs.occurred_at,
                                            vs.transcript,
                                            vs.detected_mood,
                                            vs.risk_level,
                                            1 - (vs.embedding <=> p_query_embedding) AS similarity
                                        FROM voice_sessions vs
                                        WHERE vs.user_id = p_user_id
                                          AND vs.embedding IS NOT NULL
                                          AND vs.occurred_at >= now() - make_interval(days => p_days_lookback)
                                          AND vs.occurred_at < now() - interval '24 hours'
                                        ORDER BY vs.embedding <=> p_query_embedding
                                            LIMIT p_match_count;
                                        $$;
                                        """))
            except Exception as exc:
                print(f"[init_db] pgvector omitido: {exc}")