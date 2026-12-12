from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_reports_ok() -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_schema_lists_the_health_route() -> None:
    schema = client.get("/api/openapi.json").json()

    assert "/api/health" in schema["paths"]
