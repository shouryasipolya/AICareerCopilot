import os
import sys
import tempfile
import shutil
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

root_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

# Isolate tests from the dev/prod database and ensure GEMINI_API_KEY starts empty for deterministic tests
_test_dir = tempfile.mkdtemp(prefix="career_copilot_test_")
_test_db_path = os.path.join(_test_dir, "test.db").replace("\\", "/")
os.environ["DATABASE_URL"] = f"sqlite:///{_test_db_path}"
os.environ["GEMINI_API_KEY"] = ""

from fastapi.testclient import TestClient  # noqa: E402
from backend.app.config import settings  # noqa: E402
from backend.app.database import Base, get_db  # noqa: E402
from backend.app.main import app  # noqa: E402
import backend.app.models  # noqa: E402, F401

settings.UPLOAD_DIR = os.path.join(_test_dir, "uploads")
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
settings.GEMINI_API_KEY = ""

test_engine = create_engine(
    f"sqlite:///{_test_db_path}",
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
Base.metadata.create_all(bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c
    test_engine.dispose()
    shutil.rmtree(_test_dir, ignore_errors=True)
