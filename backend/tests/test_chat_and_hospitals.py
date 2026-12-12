from unittest.mock import patch

from app.services.hospital_service import (
    HospitalLookupError,
    LocationNotFoundError,
    haversine_km,
)
from ml.ai_engine import AIServiceError


def test_chatbot_endpoints_and_emergency_detection(client, auth_headers):
    assert client.post("/chat", json={"message": "Hello"}).status_code == 401
    assert (
        client.post("/chat", json={"message": "   "}, headers=auth_headers).status_code
        == 422
    )

    with patch(
        "app.routes.chat.get_ai_chat_reply",
        return_value={
            "reply": "Chest pain requires urgent in-person evaluation. Please seek emergency care.",
            "disclaimer": "Not a diagnosis.",
            "emergency_notice": "Call local emergency services immediately.",
            "emergency_flagged": True,
            "suggested_questions": ["Should I call emergency services?"],
            "context_used": False,
            "model_used": "openai/gpt-oss-20b",
        },
    ):
        resp = client.post(
            "/chat",
            json={"message": "I am having chest pain", "include_latest_context": False},
            headers=auth_headers,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["emergency_flagged"] is True
        assert "emergency" in data["reply"].lower()

    history = client.get("/chat/history", headers=auth_headers)
    assert history.status_code == 200
    assert len(history.json()) == 2
    assert history.json()[0]["role"] == "user"
    assert history.json()[1]["role"] == "assistant"

    # AI error -> 503
    with patch(
        "app.routes.chat.get_ai_chat_reply",
        side_effect=AIServiceError("Groq unavailable"),
    ):
        fail = client.post(
            "/chat",
            json={"message": "What is normal BMI?"},
            headers=auth_headers,
        )
        assert fail.status_code == 503

    cleared = client.delete("/chat/history", headers=auth_headers)
    assert cleared.status_code == 200
    assert cleared.json()["deleted_count"] == 2
    assert client.get("/chat/history", headers=auth_headers).json() == []


def test_hospitals_validation_and_error_handling(client, auth_headers):
    assert client.get("/hospitals/nearby?location=Mumbai").status_code == 401
    assert client.get("/hospitals/nearby", headers=auth_headers).status_code == 422
    assert (
        client.get("/hospitals/nearby?lat=23.0", headers=auth_headers).status_code == 422
    )

    with patch(
        "app.routes.hospital.find_nearby_hospitals",
        side_effect=LocationNotFoundError("Could not locate 'ZzzUnknownPlace'"),
    ):
        not_found = client.get(
            "/hospitals/nearby?location=ZzzUnknownPlace", headers=auth_headers
        )
        assert not_found.status_code == 404

    with patch(
        "app.routes.hospital.find_nearby_hospitals",
        side_effect=HospitalLookupError("OSM unreachable"),
    ):
        down = client.get("/hospitals/nearby?location=Mumbai", headers=auth_headers)
        assert down.status_code == 503

    with patch(
        "app.routes.hospital.find_nearby_hospitals",
        return_value={
            "query_center": {"lat": 19.07, "lon": 72.87, "display_name": "Mumbai"},
            "radius_km": 10.0,
            "specialty_focus": "Cardiology",
            "data_source": "OpenStreetMap Nominatim API",
            "attribution": "Data © OpenStreetMap contributors",
            "guidance_note": "Call ahead.",
            "total_found": 1,
            "hospitals": [
                {
                    "id": "nom-node-10",
                    "name": "City Heart Institute",
                    "facility_type": "Hospital",
                    "lat": 19.08,
                    "lon": 72.88,
                    "distance_km": 1.5,
                    "address": "Marine Lines, Mumbai",
                    "phone": None,
                    "website": None,
                    "emergency": "yes",
                    "specialty_tags": ["Cardiology"],
                    "recommendation_note": "Matches Cardiology search focus",
                    "openstreetmap_url": "https://www.openstreetmap.org/node/10",
                    "directions_url": "https://www.openstreetmap.org/directions",
                }
            ],
        },
    ):
        ok = client.get(
            "/hospitals/nearby?location=Mumbai&specialty=Cardiology",
            headers=auth_headers,
        )
        assert ok.status_code == 200
        assert ok.json()["hospitals"][0]["name"] == "City Heart Institute"


def test_haversine_distance_accuracy():
    # ~0 km for identical coordinates, reasonable km between Mumbai & Pune (~120 km)
    assert haversine_km(19.076, 72.877, 19.076, 72.877) == 0.0
    dist = haversine_km(19.076, 72.877, 18.5204, 73.8567)
    assert 115.0 <= dist <= 130.0
