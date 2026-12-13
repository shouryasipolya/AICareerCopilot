import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from backend.app.config import settings

logger = logging.getLogger("uvicorn.error")

Base = declarative_base()


def _create_sqlite_engine(sqlite_url: str):
    return create_engine(
        sqlite_url,
        connect_args={"check_same_thread": False},
        echo=False,
    )


def get_engine():
    db_url = (settings.DATABASE_URL or "").strip()

    if db_url.startswith("sqlite"):
        sqlite_engine = _create_sqlite_engine(db_url)
        with sqlite_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Connected to SQLite database.")
        return sqlite_engine, "sqlite"

    try:
        connect_args = {"connect_timeout": 2} if db_url.startswith("mysql") else {}
        engine = create_engine(
            db_url,
            pool_pre_ping=True,
            pool_recycle=3600,
            connect_args=connect_args,
            echo=False,
        )
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        dialect = engine.dialect.name
        logger.info(f"Connected successfully to {dialect}: {db_url.split('@')[-1] if '@' in db_url else db_url}")
        return engine, dialect
    except Exception as e:
        logger.warning(
            f"Could not connect to primary database ({type(e).__name__}). "
            f"Falling back to local SQLite at {settings.FALLBACK_SQLITE_URL}."
        )
        sqlite_engine = _create_sqlite_engine(settings.FALLBACK_SQLITE_URL)
        return sqlite_engine, "sqlite"


engine, active_db_dialect = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_connection() -> bool:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def init_db():
    import backend.app.models  # noqa: F401 — registers all SQLAlchemy models
    Base.metadata.create_all(bind=engine)
    logger.info(f"Database initialized successfully with dialect: {active_db_dialect}")


init_db()
