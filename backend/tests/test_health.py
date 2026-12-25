from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_health_endpoint_returns_ok() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == "ok"
    assert data["phase"] == "phase-4-supabase-persistence"
    assert "gemini_configured" in data["config"]
    assert "supabase_configured" in data["config"]
    assert "gemini_api_key" not in str(data).lower()
    assert "supabase_service_role_key" not in str(data).lower()
