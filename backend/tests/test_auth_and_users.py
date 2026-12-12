from datetime import timedelta

from app.auth.jwt_handler import create_access_token


def test_root_and_health_endpoints(client):
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["message"] == "Welcome to MediPredict AI"

    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["database"] == "connected"


def test_signup_validation_and_duplicate_rejection(client):
    # Invalid name, invalid email, weak password
    bad = client.post(
        "/signup",
        json={"full_name": " ", "email": "not-an-email", "password": "weak"},
    )
    assert bad.status_code == 422

    # Password without digit
    no_digit = client.post(
        "/signup",
        json={
            "full_name": "Jane Doe",
            "email": "jane@example.com",
            "password": "PasswordOnly",
        },
    )
    assert no_digit.status_code == 422

    # Valid signup
    ok = client.post(
        "/signup",
        json={
            "full_name": "Jane Doe",
            "email": "Jane@Example.com",
            "password": "Password123",
        },
    )
    assert ok.status_code == 201
    body = ok.json()
    assert body["email"] == "jane@example.com"
    assert "password" not in body

    # Duplicate email (case-insensitive)
    dup = client.post(
        "/signup",
        json={
            "full_name": "Jane Doe",
            "email": "jane@example.com",
            "password": "Password123",
        },
    )
    assert dup.status_code == 400


def test_login_flows_and_profile_protection(client):
    client.post(
        "/signup",
        json={
            "full_name": "Alex Morgan",
            "email": "alex@example.com",
            "password": "Password123",
        },
    )

    # Wrong password
    bad_login = client.post(
        "/login",
        data={"username": "alex@example.com", "password": "WrongPassword1"},
    )
    assert bad_login.status_code == 401

    # OAuth2 form login
    form_login = client.post(
        "/login",
        data={"username": "ALEX@example.com", "password": "Password123"},
    )
    assert form_login.status_code == 200
    token = form_login.json()["access_token"]
    assert form_login.json()["token_type"] == "bearer"

    # JSON login endpoint
    json_login = client.post(
        "/login/json",
        json={"email": "alex@example.com", "password": "Password123"},
    )
    assert json_login.status_code == 200

    # Protected /me without token
    assert client.get("/me").status_code == 401

    # Expired token rejected
    expired = create_access_token(
        {"sub": "alex@example.com"}, expires_delta=timedelta(minutes=-5)
    )
    assert (
        client.get("/me", headers={"Authorization": f"Bearer {expired}"}).status_code
        == 401
    )

    # Valid /me and PUT /me
    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["full_name"] == "Alex Morgan"

    updated = client.put(
        "/me",
        json={"full_name": "Alex M. Morgan"},
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["full_name"] == "Alex M. Morgan"

    stats = client.get("/me/stats", headers=headers)
    assert stats.status_code == 200
    assert stats.json()["total_predictions"] == 0
