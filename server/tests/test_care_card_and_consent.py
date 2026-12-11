"""Tests for Care Card creation, validation, idempotency, and Trust Receipt isolation."""

from datetime import datetime, timedelta, timezone
from tests.conftest import auth_headers


def _future_iso(hours: int = 48) -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()


def _past_iso(hours: int = 2) -> str:
    return (datetime.now(timezone.utc) - timedelta(hours=hours)).isoformat()


def test_validation_rejects_empty_lanes_missing_fields_or_past_expiry(client):
    maya_headers = auth_headers("demo-token-student-maya")

    # No lanes
    resp = client.post(
        "/api/student/care-cards/approve-and-share",
        headers=maya_headers,
        json={
            "context": "Ctx",
            "key_stressors": "Str",
            "requested_support": "Req",
            "expires_at": _future_iso(),
            "grants": [],
        },
    )
    assert resp.status_code == 422

    # Lane with only trend and zero card fields
    resp = client.post(
        "/api/student/care-cards/approve-and-share",
        headers=maya_headers,
        json={
            "context": "Ctx",
            "key_stressors": "Str",
            "requested_support": "Req",
            "expires_at": _future_iso(),
            "grants": [
                {
                    "lane": "counseling",
                    "allow_context": False,
                    "allow_key_stressors": False,
                    "allow_requested_support": False,
                    "allow_trend": True,
                }
            ],
        },
    )
    assert resp.status_code == 422

    # Past expiry
    resp = client.post(
        "/api/student/care-cards/approve-and-share",
        headers=maya_headers,
        json={
            "context": "Ctx",
            "key_stressors": "Str",
            "requested_support": "Req",
            "expires_at": _past_iso(),
            "grants": [
                {
                    "lane": "academic_advising",
                    "allow_context": False,
                    "allow_key_stressors": True,
                    "allow_requested_support": True,
                    "allow_trend": False,
                }
            ],
        },
    )
    assert resp.status_code == 422


def test_preview_does_not_create_cases_and_idempotent_approve(client):
    maya_headers = auth_headers("demo-token-student-maya")
    payload = {
        "context": "Elevated sleep drift and deadline pressure over two days.",
        "key_stressors": "Sleep disruption and multiple upcoming deadlines.",
        "requested_support": "Could an adviser help me plan my next two deadlines?",
        "selected_concerns": ["coursework", "emotional"],
        "expires_at": _future_iso(72),
        "idempotency_key": "idem-maya-day5-1",
        "grants": [
            {
                "lane": "academic_advising",
                "allow_context": False,
                "allow_key_stressors": True,
                "allow_requested_support": True,
                "allow_trend": False,
            },
            {
                "lane": "counseling",
                "allow_context": True,
                "allow_key_stressors": False,
                "allow_requested_support": False,
                "allow_trend": True,
            },
        ],
    }

    # Preview creates zero cases (dismissal scenario creates zero cases)
    prev = client.post("/api/student/care-cards/preview", headers=maya_headers, json=payload)
    assert prev.status_code == 200
    assert len(prev.json()) == 2
    assert client.get("/api/student/receipts", headers=maya_headers).json() == []
    assert client.get("/api/staff/cases", headers=auth_headers("demo-token-staff-advising")).json() == []

    # Approve & Share creates CareCard + ConsentPassport + 2 Cases
    r1 = client.post("/api/student/care-cards/approve-and-share", headers=maya_headers, json=payload)
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["idempotent_replay"] is False
    assert len(d1["cases"]) == 2

    # Repeated submission with same idempotency_key returns exact same cases
    r2 = client.post("/api/student/care-cards/approve-and-share", headers=maya_headers, json=payload)
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["idempotent_replay"] is True
    assert d2["passport_id"] == d1["passport_id"]
    assert [c["case_id"] for c in d2["cases"]] == [c["case_id"] for c in d1["cases"]]


def test_different_student_cannot_read_or_revoke_mayas_receipt(client):
    maya_headers = auth_headers("demo-token-student-maya")
    liam_headers = auth_headers("demo-token-student-liam")

    r = client.post(
        "/api/student/care-cards/approve-and-share",
        headers=maya_headers,
        json={
            "context": "Elevated sleep drift.",
            "key_stressors": "Approaching deadlines.",
            "requested_support": "Could an adviser help me plan my next two deadlines?",
            "expires_at": _future_iso(48),
            "grants": [
                {
                    "lane": "academic_advising",
                    "allow_context": False,
                    "allow_key_stressors": True,
                    "allow_requested_support": True,
                    "allow_trend": False,
                }
            ],
        },
    )
    passport_id = r.json()["passport_id"]

    assert client.get("/api/student/receipts", headers=liam_headers).json() == []
    assert client.get(f"/api/student/receipts/{passport_id}", headers=liam_headers).status_code == 403
    assert client.post(f"/api/student/receipts/{passport_id}/revoke", headers=liam_headers).status_code == 403
