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
            "likely_issue": "Possible acute chest symptom",
            "severity": "critical",
            "ask_permission": False,
            "recommended_specialty": "Emergency",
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
        assert data["severity"] == "critical"
        assert data["ask_permission"] is False

    # Non-critical symptom asks permission for doctor vs home remedies
    with patch(
        "app.routes.chat.get_ai_chat_reply",
        return_value={
            "reply": "This could be mild seasonal throat irritation. Would you like home remedies or to consult a doctor?",
            "likely_issue": "Mild sore throat / seasonal irritation",
            "severity": "non_critical",
            "ask_permission": True,
            "recommended_specialty": "General Practice",
            "disclaimer": "Not a diagnosis.",
            "emergency_notice": "Call emergency if severe.",
            "emergency_flagged": False,
            "suggested_questions": ["How long have you had symptoms?"],
            "context_used": False,
            "model_used": "openai/gpt-oss-20b",
        },
    ):
        mild = client.post(
            "/chat",
            json={"message": "I have a mild sore throat"},
            headers=auth_headers,
        )
        assert mild.status_code == 200
        assert mild.json()["ask_permission"] is True
        assert mild.json()["severity"] == "non_critical"

    # Home remedies endpoint blocks critical keywords and serves non-critical self-care
    blocked_remedy = client.post(
        "/chat/remedies",
        json={"issue_summary": "severe chest pain"},
        headers=auth_headers,
    )
    assert blocked_remedy.status_code == 400

    with patch(
        "app.routes.chat.get_ai_home_remedies",
        return_value={
            "condition_summary": "Mild sore throat support",
            "remedies": [
                {
                    "title": "Warm Saltwater Gargle",
                    "instructions": "Gargle with half teaspoon salt in warm water.",
                    "why_it_helps": "Soothes throat discomfort.",
                }
            ],
            "precautions": ["Avoid very cold or irritating drinks."],
            "when_to_see_doctor": ["High fever or trouble swallowing."],
            "disclaimer": "Not a diagnosis.",
            "model_used": "openai/gpt-oss-20b",
        },
    ):
        rem_res = client.post(
            "/chat/remedies",
            json={"issue_summary": "Mild sore throat"},
            headers=auth_headers,
        )
        assert rem_res.status_code == 200
        assert len(rem_res.json()["remedies"]) == 1

    history = client.get("/chat/history", headers=auth_headers)
    assert history.status_code == 200
    assert len(history.json()) == 4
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
    assert cleared.json()["deleted_count"] == 4
    assert client.get("/chat/history", headers=auth_headers).json() == []


def test_hospital_geocode_and_route_endpoints(client, auth_headers):
    with patch(
        "app.routes.hospital.geocode_location",
        return_value=(23.0215, 72.58, "Ahmedabad, Gujarat, India"),
    ):
        geo = client.get("/hospitals/geocode?location=Ahmedabad", headers=auth_headers)
        assert geo.status_code == 200
        assert geo.json()["lat"] == 23.0215

    with patch(
        "app.routes.hospital.get_hospital_route",
        return_value={
            "coordinates": [[23.0215, 72.58], [23.0189, 72.5066]],
            "distance_km": 8.9,
            "duration_minutes": 10.5,
            "route_source": "OpenStreetMap OSRM",
            "steps": [
                {
                    "instruction": "Start heading west onto Main Road",
                    "street_name": "Main Road",
                    "distance_m": 450.0,
                    "duration_s": 40.0,
                    "lat": 23.0215,
                    "lon": 72.58,
                    "maneuver_type": "depart",
                    "modifier": "west",
                }
            ],
            "external_directions_url": "https://www.openstreetmap.org/directions",
        },
    ):
        route = client.get(
            "/hospitals/route?from_lat=23.0215&from_lon=72.58&to_lat=23.0189&to_lon=72.5066",
            headers=auth_headers,
        )
        assert route.status_code == 200
        assert route.json()["distance_km"] == 8.9
        assert len(route.json()["coordinates"]) == 2
        assert len(route.json()["steps"]) == 1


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
