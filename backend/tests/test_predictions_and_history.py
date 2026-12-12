import sqlite3
from unittest.mock import patch

from sqlalchemy import create_engine, text

from ml.ai_engine import AIServiceError


def _sample_ai_result():
    return {
        "predicted_disease": "Elevated Blood Glucose / Diabetes Risk Indicator",
        "confidence": None,
        "confidence_supported": False,
        "risk_level": "Elevated",
        "reason": "Fasting glucose of 145 mg/dL exceeds the normal fasting range (<100 mg/dL).",
        "recommendation": "Consult a physician and maintain balanced nutrition and physical activity.",
        "recommended_specialty": "Endocrinology",
        "disclaimer": "Informational screening only. Not a confirmed diagnosis.",
        "model_used": "openai/gpt-oss-20b",
    }


def test_prediction_auth_and_input_validation(client, auth_headers):
    # Unauthenticated blocked
    assert (
        client.post(
            "/predict",
            json={
                "age": 35,
                "gender": "Male",
                "bmi": 24.0,
                "glucose": 95,
                "blood_pressure": 120,
            },
        ).status_code
        == 401
    )

    # Out-of-bounds clinical inputs rejected with 422
    invalid_payloads = [
        {"age": 0, "gender": "Male", "bmi": 22, "glucose": 90, "blood_pressure": 120},
        {"age": 30, "gender": "Invalid", "bmi": 22, "glucose": 90, "blood_pressure": 120},
        {"age": 30, "gender": "Male", "bmi": 5, "glucose": 90, "blood_pressure": 120},
        {"age": 30, "gender": "Male", "bmi": 22, "glucose": 900, "blood_pressure": 120},
        {"age": 30, "gender": "Male", "bmi": 22, "glucose": 90, "blood_pressure": 350},
    ]
    for payload in invalid_payloads:
        assert client.post("/predict", json=payload, headers=auth_headers).status_code == 422


def test_prediction_success_ai_failure_and_user_isolation(client, auth_headers):
    # 1. AI service error returns 503 and does NOT persist fake records
    with patch(
        "app.routes.prediction.get_ai_prediction",
        side_effect=AIServiceError("Upstream AI timeout"),
    ):
        failed = client.post(
            "/predict",
            json={
                "age": 45,
                "gender": "female",
                "bmi": 27.5,
                "glucose": 145,
                "blood_pressure": 132,
            },
            headers=auth_headers,
        )
        assert failed.status_code == 503
        assert len(client.get("/history", headers=auth_headers).json()) == 0

    # 2. Successful prediction persists details without fabricated confidence
    with patch(
        "app.routes.prediction.get_ai_prediction",
        return_value=_sample_ai_result(),
    ):
        ok = client.post(
            "/predict",
            json={
                "age": 45,
                "gender": "female",
                "bmi": 27.5,
                "glucose": 145,
                "blood_pressure": 132,
            },
            headers=auth_headers,
        )
        assert ok.status_code == 201
        data = ok.json()
        assert data["confidence"] is None
        assert data["confidence_supported"] is False
        assert data["risk_level"] == "Elevated"
        assert "not a confirmed diagnosis" in data["disclaimer"].lower()
        pred_id = data["prediction_id"]

    # 3. History retrieval & /me/stats
    history = client.get("/history", headers=auth_headers).json()
    assert len(history) == 1
    assert history[0]["gender"] == "Female"
    assert history[0]["reason"]

    stats = client.get("/me/stats", headers=auth_headers).json()
    assert stats["total_predictions"] == 1
    assert stats["average_bmi"] == 27.5

    # 4. Second user cannot read or delete User 1's prediction
    client.post(
        "/signup",
        json={
            "full_name": "Second User",
            "email": "second@example.com",
            "password": "Password123",
        },
    )
    second_token = client.post(
        "/login",
        data={"username": "second@example.com", "password": "Password123"},
    ).json()["access_token"]
    second_headers = {"Authorization": f"Bearer {second_token}"}

    assert client.get("/history", headers=second_headers).json() == []
    assert client.get(f"/history/{pred_id}", headers=second_headers).status_code == 404
    assert client.delete(f"/history/{pred_id}", headers=second_headers).status_code == 404

    # 5. Owner can delete own prediction
    assert client.delete(f"/history/{pred_id}", headers=auth_headers).status_code == 200
    assert client.get("/history", headers=auth_headers).json() == []


def test_legacy_sqlite_migration_preserves_rows(tmp_path):
    legacy_db = tmp_path / "legacy.db"
    conn = sqlite3.connect(legacy_db)
    conn.execute(
        "CREATE TABLE users (id INTEGER PRIMARY KEY, full_name VARCHAR NOT NULL, email VARCHAR NOT NULL, password VARCHAR NOT NULL)"
    )
    conn.execute(
        "CREATE TABLE predictions (id INTEGER PRIMARY KEY, age INTEGER NOT NULL, gender VARCHAR NOT NULL, bmi FLOAT NOT NULL, glucose FLOAT NOT NULL, blood_pressure FLOAT NOT NULL, predicted_disease VARCHAR NOT NULL, confidence FLOAT NOT NULL, user_id INTEGER)"
    )
    conn.execute(
        "INSERT INTO users (id, full_name, email, password) VALUES (1, 'Legacy User', 'legacy@example.com', 'hash')"
    )
    conn.execute(
        "INSERT INTO predictions (id, age, gender, bmi, glucose, blood_pressure, predicted_disease, confidence, user_id) VALUES (1, 28, 'Male', 23.5, 95.0, 120.0, 'None', 95.0, 1)"
    )
    conn.commit()
    conn.close()

    # Run migration logic directly against legacy engine
    from app.database import database as db_mod

    orig_engine = db_mod.engine
    orig_url = db_mod.settings.DATABASE_URL
    try:
        test_engine = create_engine(
            f"sqlite:///{legacy_db.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        db_mod.engine = test_engine
        db_mod.settings.DATABASE_URL = f"sqlite:///{legacy_db.as_posix()}"
        db_mod._migrate_sqlite_schema()
        with test_engine.connect() as c:
            rows = c.execute(
                text("SELECT id, predicted_disease, confidence FROM predictions")
            ).fetchall()
            assert rows == [(1, "None", 95.0)]
            cols = [
                r[1] for r in c.execute(text("PRAGMA table_info(predictions)")).fetchall()
            ]
            assert "reason" in cols and "recommendation" in cols
        test_engine.dispose()
    finally:
        db_mod.engine = orig_engine
        db_mod.settings.DATABASE_URL = orig_url
