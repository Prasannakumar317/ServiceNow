"""Tests for Tier 3 urgent help, crisis resources, and optional Ulysses Contract."""

from tests.conftest import auth_headers


def test_urgent_help_without_and_with_crisis_plan(client):
    maya_headers = auth_headers("demo-token-student-maya")

    # Without plan: resources are listed, unconfigured contacts clearly labeled, simulate returns 404
    overview = client.get("/api/student/urgent-help", headers=maya_headers)
    assert overview.status_code == 200
    data = overview.json()
    assert data["crisis_plan"] is None
    assert any(r["configured"] is False for r in data["resources"])
    assert any("Unconfigured" in r["contact"] for r in data["resources"])

    sim_none = client.post("/api/student/urgent-help/simulate-plan", headers=maya_headers)
    assert sim_none.status_code == 404

    # Create optional Ulysses Contract during calm onboarding
    plan_resp = client.put(
        "/api/student/crisis-plan",
        headers=maya_headers,
        json={
            "enabled": True,
            "authorized_action": "Share a pre-approved urgent check-in request",
            "authorized_recipient": "Campus Care Coordinator (Demo)",
            "notes": "Prefer text or quiet room first.",
        },
    )
    assert plan_resp.status_code == 200
    assert plan_resp.json()["authorized_recipient"] == "Campus Care Coordinator (Demo)"

    # Simulate pre-authorized action
    sim = client.post("/api/student/urgent-help/simulate-plan", headers=maya_headers)
    assert sim.status_code == 200
    sim_data = sim.json()
    assert sim_data["simulated"] is True
    assert sim_data["authorized_action"] == "Share a pre-approved urgent check-in request"
    assert "No real call, message, or dispatch" in sim_data["message"]
