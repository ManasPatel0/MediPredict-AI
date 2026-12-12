import os
from pathlib import Path
import tempfile

import pytest
from fastapi.testclient import TestClient

# Configure an isolated temporary SQLite database before importing app modules
_TEMP_DIR = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
_TEST_DB_PATH = Path(_TEMP_DIR.name) / "test_medipredict.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH.as_posix()}"
os.environ["SECRET_KEY"] = "test-suite-only-secret-key-at-least-32-chars-long"
os.environ["ENVIRONMENT"] = "test"

from app.database.database import Base, engine, init_db  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def dispose_engine_after_session():
    yield
    engine.dispose()
    _TEMP_DIR.cleanup()


@pytest.fixture(autouse=True)
def clean_database():
    """Reset database tables between tests so each test runs in isolation."""
    Base.metadata.drop_all(bind=engine)
    init_db()
    yield


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def auth_headers(client):
    """Create a verified test user and return Authorization bearer headers."""
    client.post(
        "/signup",
        json={
            "full_name": "Test Patient",
            "email": "patient@example.com",
            "password": "Password123",
        },
    )
    login_resp = client.post(
        "/login",
        data={"username": "patient@example.com", "password": "Password123"},
    )
    token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
