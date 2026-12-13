"""Tests for server-side consent guard, per-lane allowlists, expiry, revocation, and fail-closed auditing."""

from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from app.database import SessionLocal
from app.models import AuditLog, Case, ConsentPassport, StaffAvailabilitySlot
from tests.conftest import auth_headers


def _share_maya_two_lanes(client, hours: int = 48):
    maya_headers = auth_headers("demo-token-student-maya")
    payload = {
        "context": "Two consecutive days of elevated sleep drift and academic strain.",
        "key_stressors": "Sleep disruption and two major deadlines.",
        "requested_support": "Could an adviser help me plan my next two deadlines?",
        "expires_at": (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat(),
        "idempotency_key": "maya-two-lanes-test",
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
    resp = client.post("/api/student/care-cards/approve-and-share", headers=maya_headers, json=payload)
    assert resp.status_code == 200
    data = resp.json()
    cases_by_lane = {c["lane"]: c for c in data["cases"]}
    return data["passport_id"], cases_by_lane


def test_per_lane_allowlist_and_preview_parity(client):
    maya_headers = auth_headers("demo-token-student-maya")
    adv_headers = auth_headers("demo-token-staff-advising")
    coun_headers = auth_headers("demo-token-staff-counseling")
    fin_headers = auth_headers("demo-token-staff-finaid")

    passport_id, cases = _share_maya_two_lanes(client)
    adv_case_id = cases["academic_advising"]["case_id"]
    coun_case_id = cases["counseling"]["case_id"]

    # Advising detail: ONLY key_stressors & requested_support; NO context, NO trend
    adv_detail = client.get(f"/api/staff/cases/{adv_case_id}", headers=adv_headers)
    assert adv_detail.status_code == 200
    adv_json = adv_detail.json()
    assert adv_json["key_stressors"] == "Sleep disruption and two major deadlines."
    assert adv_json["requested_support"] == "Could an adviser help me plan my next two deadlines?"
    assert "context" not in adv_json
    assert "trend" not in adv_json

    # Advising trend endpoint must be blocked (403)
    assert client.get(f"/api/staff/cases/{adv_case_id}/trend", headers=adv_headers).status_code == 403

    # Counseling detail: ONLY context & trend; NO key_stressors, NO requested_support
    coun_detail = client.get(f"/api/staff/cases/{coun_case_id}", headers=coun_headers)
    assert coun_detail.status_code == 200
    coun_json = coun_detail.json()
    assert coun_json["context"] == "Two consecutive days of elevated sleep drift and academic strain."
    assert "trend" in coun_json and len(coun_json["trend"]) == 7
    assert "key_stressors" not in coun_json
    assert "requested_support" not in coun_json

    # Unauthorized lanes cannot read Advising or Counseling cases
    assert client.get(f"/api/staff/cases/{adv_case_id}", headers=coun_headers).status_code == 403
    assert client.get(f"/api/staff/cases/{adv_case_id}", headers=fin_headers).status_code == 403
    assert client.get("/api/staff/cases", headers=fin_headers).json() == []

    # Student Trust Receipt records disclosures with field names and NO field content
    receipt = client.get(f"/api/student/receipts/{passport_id}", headers=maya_headers).json()
    viewed_entries = [a for a in receipt["audit_history"] if a["action"] == "case_viewed"]
    assert len(viewed_entries) == 2
    for entry in viewed_entries:
        raw_str = str(entry)
        assert "Sleep disruption" not in raw_str
        assert "plan my next two deadlines" not in raw_str


def test_slot_booking_conflict_and_status_workflow(client):
    maya_headers = auth_headers("demo-token-student-maya")
    adv_headers = auth_headers("demo-token-staff-advising")
    liam_headers = auth_headers("demo-token-student-liam")

    passport_id, cases = _share_maya_two_lanes(client)
    adv_case_id = cases["academic_advising"]["case_id"]

    # Confirm suggested slot
    detail = client.get(f"/api/staff/cases/{adv_case_id}", headers=adv_headers).json()
    slot_id = detail["suggested_slot"]["id"]

    booked = client.post(
        f"/api/staff/cases/{adv_case_id}/confirm-slot",
        headers=adv_headers,
        json={"slot_id": slot_id},
    )
    assert booked.status_code == 200
    assert booked.json()["status"] == "Contact scheduled"
    assert booked.json()["scheduled_slot_label"] is not None

    # Student sees confirmed appointment on Trust Receipt
    receipt = client.get(f"/api/student/receipts/{passport_id}", headers=maya_headers).json()
    assert len(receipt["appointments"]) == 1
    assert receipt["appointments"][0]["status"] == "Contact scheduled"

    # Second student creates a case in Academic Advising -> attempting same slot returns 409 Conflict
    r_liam = client.post(
        "/api/student/care-cards/approve-and-share",
        headers=liam_headers,
        json={
            "context": "Course load check-in.",
            "key_stressors": "Lab schedule.",
            "requested_support": "Schedule review.",
            "expires_at": (datetime.now(timezone.utc) + timedelta(hours=48)).isoformat(),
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
    liam_case_id = r_liam.json()["cases"][0]["case_id"]
    conflict = client.post(
        f"/api/staff/cases/{liam_case_id}/confirm-slot",
        headers=adv_headers,
        json={"slot_id": slot_id},
    )
    assert conflict.status_code == 409

    # Move Maya's case to Closed
    closed = client.patch(
        f"/api/staff/cases/{adv_case_id}/status",
        headers=adv_headers,
        json={"status": "Closed"},
    )
    assert closed.status_code == 200
    assert closed.json()["status"] == "Closed"


def test_revocation_denies_staff_reads_writes_and_keeps_receipt_history(client):
    maya_headers = auth_headers("demo-token-student-maya")
    adv_headers = auth_headers("demo-token-staff-advising")

    passport_id, cases = _share_maya_two_lanes(client)
    adv_case_id = cases["academic_advising"]["case_id"]

    # Staff views case before revocation
    assert client.get(f"/api/staff/cases/{adv_case_id}", headers=adv_headers).status_code == 200

    # Maya revokes access
    revoked = client.post(f"/api/student/receipts/{passport_id}/revoke", headers=maya_headers)
    assert revoked.status_code == 200
    r_json = revoked.json()
    assert r_json["is_active"] is False
    assert r_json["revoked_at"] is not None
    assert any(a["action"] == "consent_revoked" for a in r_json["audit_history"])

    # Staff queue is now empty and direct read/write return 403
    assert client.get("/api/staff/cases", headers=adv_headers).json() == []
    assert client.get(f"/api/staff/cases/{adv_case_id}", headers=adv_headers).status_code == 403
    assert (
        client.patch(
            f"/api/staff/cases/{adv_case_id}/status",
            headers=adv_headers,
            json={"status": "Closed"},
        ).status_code
        == 403
    )


def test_expired_passport_denies_staff_access(client):
    adv_headers = auth_headers("demo-token-staff-advising")
    passport_id, cases = _share_maya_two_lanes(client)
    adv_case_id = cases["academic_advising"]["case_id"]

    # Force passport expiry in DB to past
    db = SessionLocal()
    try:
        passport = db.query(ConsentPassport).filter(ConsentPassport.id == passport_id).first()
        passport.expires_at = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=5)
        db.commit()
    finally:
        db.close()

    assert client.get("/api/staff/cases", headers=adv_headers).json() == []
    assert client.get(f"/api/staff/cases/{adv_case_id}", headers=adv_headers).status_code == 403


def test_fail_closed_when_audit_logging_fails(client):
    adv_headers = auth_headers("demo-token-staff-advising")
    _passport_id, cases = _share_maya_two_lanes(client)
    adv_case_id = cases["academic_advising"]["case_id"]

    with patch("app.routers.staff.write_audit_entry", side_effect=RuntimeError("Disk full")):
        # Note: if write_audit_entry raises inside router, FastAPI returns 500 and NO case fields
        try:
            resp = client.get(f"/api/staff/cases/{adv_case_id}", headers=adv_headers)
            assert resp.status_code == 500
            assert "Sleep disruption" not in resp.text
            assert "plan my next two deadlines" not in resp.text
        except RuntimeError:
            # TestClient may re-raise unhandled non-HTTPException; confirm no disclosure occurred
            pass

    # Verify no case_viewed audit row was written during the failed call
    db = SessionLocal()
    try:
        viewed = db.query(AuditLog).filter(AuditLog.action == "case_viewed").all()
        assert len(viewed) == 0
    finally:
        db.close()


def test_mutations_roll_back_when_audit_logging_fails(client):
    maya_headers = auth_headers("demo-token-student-maya")
    adv_headers = auth_headers("demo-token-staff-advising")
    passport_id, cases = _share_maya_two_lanes(client)
    adv_case_id = cases["academic_advising"]["case_id"]

    detail = client.get(f"/api/staff/cases/{adv_case_id}", headers=adv_headers).json()
    slot_id = detail["suggested_slot"]["id"]

    with patch("app.routers.staff.write_audit_entry", side_effect=RuntimeError("Disk full")):
        try:
            client.post(
                f"/api/staff/cases/{adv_case_id}/confirm-slot",
                headers=adv_headers,
                json={"slot_id": slot_id},
            )
        except RuntimeError:
            pass

        try:
            client.patch(
                f"/api/staff/cases/{adv_case_id}/status",
                headers=adv_headers,
                json={"status": "Closed"},
            )
        except RuntimeError:
            pass

    with patch("app.routers.student.write_audit_entry", side_effect=RuntimeError("Disk full")):
        try:
            client.post(f"/api/student/receipts/{passport_id}/revoke", headers=maya_headers)
        except RuntimeError:
            pass

    db = SessionLocal()
    try:
        case_row = db.query(Case).filter(Case.id == adv_case_id).first()
        slot_row = db.query(StaffAvailabilitySlot).filter(StaffAvailabilitySlot.id == slot_id).first()
        passport_row = db.query(ConsentPassport).filter(ConsentPassport.id == passport_id).first()

        assert case_row.status == "New"
        assert case_row.scheduled_slot_id is None
        assert slot_row.is_booked is False
        assert slot_row.booked_case_id is None
        assert passport_row.revoked_at is None
    finally:
        db.close()
