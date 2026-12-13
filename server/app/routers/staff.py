"""Staff lane portal API routes guarded by the centralized consent guard."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import require_staff_session
from app.consent_guard import (
    build_staff_case_detail,
    build_staff_case_summary,
    get_sanitized_trend_for_student,
    granted_field_names,
    is_passport_active,
    verify_staff_case_access,
    write_audit_entry,
)
from app.database import get_db
from app.models import CareCard, Case, ConsentGrant, ConsentPassport, StaffAvailabilitySlot, User, utcnow
from app.schemas import ConfirmSlotRequest, SessionInfo, TrendPointOut, UpdateCaseStatusRequest

router = APIRouter(prefix="/api/staff", tags=["staff"])


@router.get("/cases")
def list_staff_cases(
    session: SessionInfo = Depends(require_staff_session),
    db: Session = Depends(get_db),
):
    """Return authorized cases for the staff caller's lane only, using allowlisted summaries."""
    rows = (
        db.query(Case, ConsentPassport, ConsentGrant, CareCard, User)
        .join(ConsentPassport, Case.passport_id == ConsentPassport.id)
        .join(
            ConsentGrant,
            (ConsentGrant.passport_id == ConsentPassport.id) & (ConsentGrant.lane == session.lane),
        )
        .join(CareCard, Case.care_card_id == CareCard.id)
        .join(User, Case.student_id == User.id)
        .filter(Case.lane == session.lane)
        .order_by(Case.created_at.desc())
        .all()
    )

    now = utcnow()
    authorized_items = []
    for case, passport, grant, card, student in rows:
        if not is_passport_active(passport, now=now):
            continue
        if not (grant.allow_context or grant.allow_key_stressors or grant.allow_requested_support):
            continue
        authorized_items.append(
            build_staff_case_summary(case, card, passport, grant, student.display_name)
        )

    return authorized_items


@router.get("/cases/{case_id}")
def get_staff_case_detail(
    case_id: str,
    session: SessionInfo = Depends(require_staff_session),
    db: Session = Depends(get_db),
):
    """Return allowlisted case detail and fail-closed audit the disclosure."""
    ctx = verify_staff_case_access(db, session, case_id)
    student = db.query(User).filter(User.id == ctx.case.student_id).first()
    student_name = student.display_name if student else "Student"

    disclosed = granted_field_names(ctx.grant, include_trend=True)
    # Fail-closed: audit entry MUST succeed before returning any disclosed case details
    write_audit_entry(
        db,
        student_id=ctx.case.student_id,
        passport_id=ctx.passport.id,
        case_id=ctx.case.id,
        actor_id=session.user_id,
        actor_name=session.display_name,
        actor_lane=session.lane,
        action="case_viewed",
        disclosed_fields=disclosed,
    )

    return build_staff_case_detail(db, ctx, student_name)


@router.get("/cases/{case_id}/trend", response_model=list[TrendPointOut])
def get_staff_case_trend(
    case_id: str,
    session: SessionInfo = Depends(require_staff_session),
    db: Session = Depends(get_db),
):
    """Return sanitized 7-day trend ONLY if allow_trend is granted for this lane."""
    ctx = verify_staff_case_access(db, session, case_id, require_trend=True)
    write_audit_entry(
        db,
        student_id=ctx.case.student_id,
        passport_id=ctx.passport.id,
        case_id=ctx.case.id,
        actor_id=session.user_id,
        actor_name=session.display_name,
        actor_lane=session.lane,
        action="trend_viewed",
        disclosed_fields=["seven_day_trend"],
    )
    return get_sanitized_trend_for_student(db, ctx.case.student_id, max_day=7)


@router.post("/cases/{case_id}/confirm-slot")
def confirm_staff_slot(
    case_id: str,
    payload: ConfirmSlotRequest,
    session: SessionInfo = Depends(require_staff_session),
    db: Session = Depends(get_db),
):
    """Confirm a first-contact appointment slot and move case to Contact scheduled."""
    ctx = verify_staff_case_access(db, session, case_id)

    slot = (
        db.query(StaffAvailabilitySlot)
        .filter(
            StaffAvailabilitySlot.id == payload.slot_id,
            StaffAvailabilitySlot.lane == session.lane,
        )
        .first()
    )
    if slot is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected appointment slot was not found for this department.",
        )

    if slot.is_booked and slot.booked_case_id != ctx.case.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This time slot was just booked by another case. Please select another available slot.",
        )

    # Release any previously held slot on this case if changing
    if ctx.case.scheduled_slot_id and ctx.case.scheduled_slot_id != slot.id:
        old_slot = (
            db.query(StaffAvailabilitySlot)
            .filter(StaffAvailabilitySlot.id == ctx.case.scheduled_slot_id)
            .first()
        )
        if old_slot:
            old_slot.is_booked = False
            old_slot.booked_case_id = None

    slot.is_booked = True
    slot.booked_case_id = ctx.case.id
    ctx.case.scheduled_slot_id = slot.id
    ctx.case.scheduled_slot_label = slot.label
    if ctx.case.status == "New":
        ctx.case.status = "Contact scheduled"
    ctx.case.updated_at = utcnow()

    try:
        db.flush()
        write_audit_entry(
            db,
            student_id=ctx.case.student_id,
            passport_id=ctx.passport.id,
            case_id=ctx.case.id,
            actor_id=session.user_id,
            actor_name=session.display_name,
            actor_lane=session.lane,
            action="slot_confirmed",
            disclosed_fields=["appointment_slot"],
        )
    except Exception:
        db.rollback()
        raise

    student = db.query(User).filter(User.id == ctx.case.student_id).first()
    return build_staff_case_detail(db, ctx, student.display_name if student else "Student")


@router.patch("/cases/{case_id}/status")
def update_staff_case_status(
    case_id: str,
    payload: UpdateCaseStatusRequest,
    session: SessionInfo = Depends(require_staff_session),
    db: Session = Depends(get_db),
):
    """Move an authorized case through New -> Contact scheduled -> Closed."""
    ctx = verify_staff_case_access(db, session, case_id)

    allowed_transitions = {
        "New": {"New", "Contact scheduled", "Closed"},
        "Contact scheduled": {"Contact scheduled", "Closed"},
        "Closed": {"Closed"},
    }
    if payload.status not in allowed_transitions.get(ctx.case.status, set()):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot move case from {ctx.case.status} to {payload.status}.",
        )

    ctx.case.status = payload.status
    ctx.case.updated_at = utcnow()

    try:
        db.flush()
        write_audit_entry(
            db,
            student_id=ctx.case.student_id,
            passport_id=ctx.passport.id,
            case_id=ctx.case.id,
            actor_id=session.user_id,
            actor_name=session.display_name,
            actor_lane=session.lane,
            action="status_updated",
            disclosed_fields=[payload.status],
        )
    except Exception:
        db.rollback()
        raise

    student = db.query(User).filter(User.id == ctx.case.student_id).first()
    return build_staff_case_detail(db, ctx, student.display_name if student else "Student")
