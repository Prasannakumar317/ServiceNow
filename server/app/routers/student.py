"""Student-facing API routes: signals timeline, Care Card preview/share, Trust Receipt, Revoke, Urgent Help."""

import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import require_student_session
from app.config import CRISIS_RESOURCES, LANE_DEFAULT_STAFF, LANE_LABELS
from app.safety_classifier import classify_message_safety, generate_companion_chat_reply
from app.consent_guard import (
    build_preview_projection,
    build_staff_case_summary,
    granted_field_names,
    is_passport_active,
    normalize_utc,
    to_iso_utc,
    write_audit_entry,
)
from app.database import get_db
from app.models import (
    AuditLog,
    CareCard,
    Case,
    ConsentGrant,
    ConsentPassport,
    CrisisPlan,
    DailySignal,
    User,
    utcnow,
)
from app.schemas import (
    AuditEntryOut,
    CareCardShareRequest,
    CareCardShareResponse,
    CompanionChatOut,
    CompanionChatRequest,
    CrisisPlanInput,
    CrisisPlanOut,
    CrisisResourceOut,
    DailySignalOut,
    GrantPermissionOut,
    PreviewProjectionOut,
    SafetyClassifyOut,
    SafetyClassifyRequest,
    SessionInfo,
    SimulateCrisisPlanResponse,
    TimelineResponse,
    TrustReceiptOut,
    UrgentHelpOverviewOut,
)

router = APIRouter(prefix="/api/student", tags=["student"])


def _next_case_sequence(db: Session) -> int:
    """Compute the next sequential PB-2026-XXXX number without colliding after deletions."""
    prefix = "PB-2026-"
    existing_codes = db.query(Case.reference_code).all()
    max_num = 0
    for (code,) in existing_codes:
        if code and code.startswith(prefix):
            suffix = code[len(prefix):]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return max_num


def _validate_share_payload(payload: CareCardShareRequest):
    """Validate future expiry, at least one lane, and at least one approved card field per selected lane."""
    expires_utc = normalize_utc(payload.expires_at)
    if expires_utc <= utcnow():
        raise HTTPException(
            status_code=422,
            detail="Consent expiry must be in the future.",
        )

    if not payload.grants:
        raise HTTPException(
            status_code=422,
            detail="Select at least one department lane before sharing.",
        )

    seen_lanes = set()
    for g in payload.grants:
        if g.lane in seen_lanes:
            raise HTTPException(
                status_code=422,
                detail=f"Duplicate lane grant for {g.lane}.",
            )
        seen_lanes.add(g.lane)
        if not g.has_card_field():
            raise HTTPException(
                status_code=422,
                detail=f"At least one Care Card line (Context, Key stressors, or Requested support) is required for {LANE_LABELS.get(g.lane, g.lane)}.",
            )

    return expires_utc


@router.get("/timeline", response_model=TimelineResponse)
def get_student_timeline(
    day: int = Query(default=5, ge=1, le=7),
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Return scored daily signals strictly through the selected demo day."""
    rows = (
        db.query(DailySignal)
        .filter(
            DailySignal.student_id == session.user_id,
            DailySignal.day_index >= 1,
            DailySignal.day_index <= day,
        )
        .order_by(DailySignal.day_index.asc())
        .all()
    )
    if not rows:
        raise HTTPException(status_code=404, detail="No signal timeline found for student.")

    visible_days = [
        DailySignalOut(
            day_index=r.day_index,
            day_label=r.day_label,
            sleep_drift=r.sleep_drift,
            sentiment=r.sentiment,
            withdrawal=r.withdrawal,
            deadline_pressure=r.deadline_pressure,
            is_missing=r.is_missing,
            daily_points=r.daily_points,
            sustained_score=r.sustained_score,
            tier=r.tier,
            reason=r.reason,
        )
        for r in rows
    ]

    current_day = visible_days[-1]
    upcoming = [f"Day {d}" for d in range(day + 1, 8)]

    return TimelineResponse(
        student_id=session.user_id,
        student_name=session.display_name,
        selected_day=day,
        current_day=current_day,
        visible_days=visible_days,
        upcoming_days=upcoming,
        prototype_rule_note=(
            "Prototype check-in rule: daily points = min(8, sleep + withdrawal + deadline + 2 * max(0, -sentiment)); "
            "sustained score = lower of today and yesterday (0 without both). Tier 2 triggers at sustained >= 5 or "
            "sleep drift >= 2 for 3 consecutive days. Separate from urgent help."
        ),
    )


@router.post("/care-cards/preview", response_model=list[PreviewProjectionOut])
def preview_care_card(
    payload: CareCardShareRequest,
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Return Step 3 per-lane projections using the exact staff projection helper."""
    expires_utc = _validate_share_payload(payload)
    projections = []
    for g in payload.grants:
        projections.append(
            build_preview_projection(
                db,
                student_id=session.user_id,
                lane=g.lane,
                expires_at=expires_utc,
                context=payload.context.strip(),
                key_stressors=payload.key_stressors.strip(),
                requested_support=payload.requested_support.strip(),
                allow_context=g.allow_context,
                allow_key_stressors=g.allow_key_stressors,
                allow_requested_support=g.allow_requested_support,
                allow_trend=g.allow_trend,
            )
        )
    return projections


@router.post("/care-cards/approve-and-share", response_model=CareCardShareResponse)
def approve_and_share_care_card(
    payload: CareCardShareRequest,
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Atomically create CareCard, ConsentPassport, per-lane Grants, and Cases (idempotent)."""
    expires_utc = _validate_share_payload(payload)
    idem_key = (payload.idempotency_key or "").strip() or str(uuid.uuid4())

    # Idempotency check: repeated submissions return the exact same cases
    existing_card = (
        db.query(CareCard)
        .filter(CareCard.student_id == session.user_id, CareCard.idempotency_key == idem_key)
        .first()
    )
    if existing_card is not None:
        passport = db.query(ConsentPassport).filter(ConsentPassport.care_card_id == existing_card.id).first()
        cases = (
            db.query(Case)
            .filter(Case.passport_id == passport.id)
            .order_by(Case.created_at.asc())
            .all()
        )
        grants_by_lane = {
            g.lane: g
            for g in db.query(ConsentGrant).filter(ConsentGrant.passport_id == passport.id).all()
        }
        return CareCardShareResponse(
            care_card_id=existing_card.id,
            passport_id=passport.id,
            expires_at=to_iso_utc(passport.expires_at),
            cases=[
                build_staff_case_summary(
                    c,
                    existing_card,
                    passport,
                    grants_by_lane[c.lane],
                    session.display_name,
                )
                for c in cases
            ],
            idempotent_replay=True,
        )

    card_id = f"cc-{uuid.uuid4().hex[:10]}"
    passport_id = f"cp-{uuid.uuid4().hex[:10]}"
    now = utcnow()

    try:
        card = CareCard(
            id=card_id,
            student_id=session.user_id,
            context=payload.context.strip(),
            key_stressors=payload.key_stressors.strip(),
            requested_support=payload.requested_support.strip(),
            selected_concerns_json=json.dumps(payload.selected_concerns),
            idempotency_key=idem_key,
            created_at=now,
        )
        db.add(card)

        passport = ConsentPassport(
            id=passport_id,
            care_card_id=card_id,
            student_id=session.user_id,
            expires_at=expires_utc,
            revoked_at=None,
            created_at=now,
        )
        db.add(passport)
        db.flush()

        base_case_num = _next_case_sequence(db)
        created_cases: list[tuple[Case, ConsentGrant]] = []

        for idx, g in enumerate(payload.grants, start=1):
            grant = ConsentGrant(
                passport_id=passport_id,
                lane=g.lane,
                allow_context=g.allow_context,
                allow_key_stressors=g.allow_key_stressors,
                allow_requested_support=g.allow_requested_support,
                allow_trend=g.allow_trend,
            )
            db.add(grant)

            case_num = base_case_num + idx
            ref_code = f"PB-2026-{case_num:04d}"
            case = Case(
                id=f"case-{uuid.uuid4().hex[:10]}",
                reference_code=ref_code,
                care_card_id=card_id,
                passport_id=passport_id,
                student_id=session.user_id,
                lane=g.lane,
                status="New",
                assigned_staff_name=LANE_DEFAULT_STAFF.get(g.lane, "Campus Support"),
                created_at=now,
                updated_at=now,
            )
            db.add(case)
            created_cases.append((case, grant))

        # Initial audit entry recording consent granted (only lane & field names, never contents)
        for case, grant in created_cases:
            db.add(
                AuditLog(
                    student_id=session.user_id,
                    passport_id=passport_id,
                    case_id=case.id,
                    actor_id=session.user_id,
                    actor_name=session.display_name,
                    actor_lane=grant.lane,
                    action="consent_granted",
                    disclosed_fields_json=json.dumps(granted_field_names(grant, include_trend=True)),
                    created_at=now,
                )
            )

        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to commit Care Card and Consent Passport atomically.",
        ) from exc

    return CareCardShareResponse(
        care_card_id=card.id,
        passport_id=passport.id,
        expires_at=to_iso_utc(passport.expires_at),
        cases=[
            build_staff_case_summary(case, card, passport, grant, session.display_name)
            for case, grant in created_cases
        ],
        idempotent_replay=False,
    )


def _serialize_trust_receipt(db: Session, passport: ConsentPassport) -> TrustReceiptOut:
    """Build TrustReceiptOut for a ConsentPassport owned by the authenticated student."""
    grants = (
        db.query(ConsentGrant)
        .filter(ConsentGrant.passport_id == passport.id)
        .order_by(ConsentGrant.id.asc())
        .all()
    )
    cases_by_lane = {
        c.lane: c for c in db.query(Case).filter(Case.passport_id == passport.id).all()
    }
    audit_rows = (
        db.query(AuditLog)
        .filter(AuditLog.passport_id == passport.id)
        .order_by(AuditLog.created_at.asc(), AuditLog.id.asc())
        .all()
    )

    grant_items: list[GrantPermissionOut] = []
    appointments: list[dict] = []
    for g in grants:
        c = cases_by_lane.get(g.lane)
        fields = granted_field_names(g, include_trend=True)
        grant_items.append(
            GrantPermissionOut(
                lane=g.lane,
                lane_label=LANE_LABELS.get(g.lane, g.lane),
                allow_context=g.allow_context,
                allow_key_stressors=g.allow_key_stressors,
                allow_requested_support=g.allow_requested_support,
                allow_trend=g.allow_trend,
                granted_fields=fields,
                case_id=c.id if c else None,
                case_reference=c.reference_code if c else None,
                case_status=c.status if c else None,
                scheduled_slot_label=c.scheduled_slot_label if c else None,
            )
        )
        if c and c.scheduled_slot_label:
            appointments.append(
                {
                    "case_id": c.id,
                    "case_reference": c.reference_code,
                    "lane": g.lane,
                    "lane_label": LANE_LABELS.get(g.lane, g.lane),
                    "staff_name": c.assigned_staff_name,
                    "slot_label": c.scheduled_slot_label,
                    "status": c.status,
                }
            )

    history = [
        AuditEntryOut(
            id=a.id,
            case_id=a.case_id,
            actor_name=a.actor_name,
            actor_lane=a.actor_lane,
            actor_lane_label=LANE_LABELS.get(a.actor_lane, a.actor_lane) if a.actor_lane else None,
            action=a.action,
            disclosed_fields=json.loads(a.disclosed_fields_json or "[]"),
            created_at=to_iso_utc(a.created_at),
        )
        for a in audit_rows
    ]

    return TrustReceiptOut(
        passport_id=passport.id,
        care_card_id=passport.care_card_id,
        student_id=passport.student_id,
        created_at=to_iso_utc(passport.created_at),
        expires_at=to_iso_utc(passport.expires_at),
        revoked_at=to_iso_utc(passport.revoked_at) if passport.revoked_at else None,
        is_active=is_passport_active(passport),
        grants=grant_items,
        appointments=appointments,
        audit_history=history,
    )


@router.get("/receipts", response_model=list[TrustReceiptOut])
def list_my_trust_receipts(
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """List Trust Receipts owned by the current authenticated student."""
    passports = (
        db.query(ConsentPassport)
        .filter(ConsentPassport.student_id == session.user_id)
        .order_by(ConsentPassport.created_at.desc())
        .all()
    )
    return [_serialize_trust_receipt(db, p) for p in passports]


@router.get("/receipts/{passport_id}", response_model=TrustReceiptOut)
def get_trust_receipt(
    passport_id: str,
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Fetch a specific Trust Receipt; denies access if it belongs to another student."""
    passport = db.query(ConsentPassport).filter(ConsentPassport.id == passport_id).first()
    if passport is None or passport.student_id != session.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this Trust Receipt.",
        )
    return _serialize_trust_receipt(db, passport)


@router.post("/receipts/{passport_id}/revoke", response_model=TrustReceiptOut)
def revoke_trust_receipt(
    passport_id: str,
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Immediately revoke a ConsentPassport while keeping the receipt and history for the student."""
    passport = db.query(ConsentPassport).filter(ConsentPassport.id == passport_id).first()
    if passport is None or passport.student_id != session.user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to revoke this Consent Passport.",
        )

    if passport.revoked_at is None:
        affected_lanes = [
            g.lane for g in db.query(ConsentGrant).filter(ConsentGrant.passport_id == passport.id).all()
        ]
        passport.revoked_at = utcnow()
        try:
            db.flush()
            write_audit_entry(
                db,
                student_id=session.user_id,
                passport_id=passport.id,
                case_id=None,
                actor_id=session.user_id,
                actor_name=session.display_name,
                actor_lane=None,
                action="consent_revoked",
                disclosed_fields=affected_lanes,
            )
        except Exception:
            db.rollback()
            raise
        db.refresh(passport)

    return _serialize_trust_receipt(db, passport)


@router.get("/urgent-help", response_model=UrgentHelpOverviewOut)
def get_urgent_help_overview(
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Return configured crisis resources and optional Ulysses Contract (no scores/charts)."""
    plan = db.query(CrisisPlan).filter(CrisisPlan.student_id == session.user_id).first()
    plan_out = (
        CrisisPlanOut(
            id=plan.id,
            student_id=plan.student_id,
            enabled=plan.enabled,
            authorized_action=plan.authorized_action,
            authorized_recipient=plan.authorized_recipient,
            notes=plan.notes,
            updated_at=to_iso_utc(plan.updated_at),
        )
        if plan
        else None
    )

    return UrgentHelpOverviewOut(
        resources=[CrisisResourceOut(**r) for r in CRISIS_RESOURCES],
        crisis_plan=plan_out,
        demo_notice=(
            "Prototype safety notice: PulseBridge never places real calls, text messages, or emergency dispatches "
            "automatically. Actions authorized in a Crisis Plan are simulated locally in this demo."
        ),
    )


@router.put("/crisis-plan", response_model=CrisisPlanOut)
def upsert_crisis_plan(
    payload: CrisisPlanInput,
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Create or update the student's optional Ulysses Contract during calm onboarding."""
    plan = db.query(CrisisPlan).filter(CrisisPlan.student_id == session.user_id).first()
    now = utcnow()
    if plan is None:
        plan = CrisisPlan(
            id=f"plan-{uuid.uuid4().hex[:10]}",
            student_id=session.user_id,
            enabled=payload.enabled,
            authorized_action=payload.authorized_action.strip(),
            authorized_recipient=payload.authorized_recipient.strip(),
            notes=payload.notes.strip(),
            updated_at=now,
        )
        db.add(plan)
    else:
        plan.enabled = payload.enabled
        plan.authorized_action = payload.authorized_action.strip()
        plan.authorized_recipient = payload.authorized_recipient.strip()
        plan.notes = payload.notes.strip()
        plan.updated_at = now

    db.commit()
    db.refresh(plan)
    return CrisisPlanOut(
        id=plan.id,
        student_id=plan.student_id,
        enabled=plan.enabled,
        authorized_action=plan.authorized_action,
        authorized_recipient=plan.authorized_recipient,
        notes=plan.notes,
        updated_at=to_iso_utc(plan.updated_at),
    )


@router.delete("/crisis-plan")
def delete_crisis_plan(
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Allow student to skip/clear their optional Ulysses Contract."""
    plan = db.query(CrisisPlan).filter(CrisisPlan.student_id == session.user_id).first()
    if plan is not None:
        db.delete(plan)
        db.commit()
    return {"cleared": True}


@router.post("/urgent-help/simulate-plan", response_model=SimulateCrisisPlanResponse)
def simulate_crisis_plan(
    session: SessionInfo = Depends(require_student_session),
    db: Session = Depends(get_db),
):
    """Simulate ONLY the previously authorized Ulysses Contract action and recipient."""
    plan = db.query(CrisisPlan).filter(CrisisPlan.student_id == session.user_id).first()
    if plan is None or not plan.enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active pre-authorized crisis plan exists. Choose a resource or next step manually.",
        )

    return SimulateCrisisPlanResponse(
        simulated=True,
        authorized_action=plan.authorized_action,
        authorized_recipient=plan.authorized_recipient,
        message=(
            f"Simulated demo outcome only: recorded intent to '{plan.authorized_action}' "
            f"with '{plan.authorized_recipient}'. No real call, message, or dispatch was triggered."
        ),
        timestamp=to_iso_utc(utcnow()),
    )


@router.post("/safety/classify", response_model=SafetyClassifyOut)
def classify_student_message_safety(
    payload: SafetyClassifyRequest,
    _session: SessionInfo = Depends(require_student_session),
):
    """Run the two-stage Tier 3 safety pre-screen and structured classifier with 5-message sliding window."""
    result = classify_message_safety(payload.message, history=payload.history)
    return SafetyClassifyOut(**result.model_dump())


@router.post("/companion/chat", response_model=CompanionChatOut)
def student_companion_chat(
    payload: CompanionChatRequest,
    _session: SessionInfo = Depends(require_student_session),
):
    """Safety-first companion chat endpoint (does not store raw messages in database)."""
    out = generate_companion_chat_reply(payload.message, history=payload.history)
    return CompanionChatOut(
        reply=out["reply"],
        safety=SafetyClassifyOut(**out["safety"].model_dump()),
    )
