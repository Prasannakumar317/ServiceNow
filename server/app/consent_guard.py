"""Single server-side consent guard, allowlist projection, and fail-closed audit logger."""

from dataclasses import dataclass
from datetime import datetime, timezone
import json
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.config import LANE_LABELS, VALID_LANES
from app.models import (
    AuditLog,
    CareCard,
    Case,
    ConsentGrant,
    ConsentPassport,
    DailySignal,
    StaffAvailabilitySlot,
    utcnow,
)
from app.schemas import (
    PreviewProjectionOut,
    SessionInfo,
    StaffCaseDetailOut,
    StaffCaseSummaryOut,
    StaffSlotOut,
    TrendPointOut,
)


def to_iso_utc(dt: datetime) -> str:
    """Format a UTC datetime consistently with Z suffix."""
    if dt.tzinfo is not None:
        dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt.isoformat() + "Z"


def normalize_utc(dt: datetime) -> datetime:
    """Normalize any datetime to naive UTC for comparison and SQLite storage."""
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


@dataclass
class AuthorizedCaseContext:
    """Verified staff access bundle returned by the consent guard."""

    case: Case
    care_card: CareCard
    passport: ConsentPassport
    grant: ConsentGrant


def granted_field_names_from_flags(
    *,
    allow_context: bool,
    allow_key_stressors: bool,
    allow_requested_support: bool,
    allow_trend: bool,
    include_trend: bool = True,
) -> list[str]:
    """Return canonical list of granted field names from boolean consent flags."""
    fields: list[str] = []
    if allow_context:
        fields.append("context")
    if allow_key_stressors:
        fields.append("key_stressors")
    if allow_requested_support:
        fields.append("requested_support")
    if include_trend and allow_trend:
        fields.append("seven_day_trend")
    return fields


def granted_field_names(grant: ConsentGrant, include_trend: bool = True) -> list[str]:
    """Return canonical list of granted field names for allowlisting and audit logs."""
    return granted_field_names_from_flags(
        allow_context=grant.allow_context,
        allow_key_stressors=grant.allow_key_stressors,
        allow_requested_support=grant.allow_requested_support,
        allow_trend=grant.allow_trend,
        include_trend=include_trend,
    )


def write_audit_entry(
    db: Session,
    *,
    student_id: str,
    passport_id: str,
    case_id: Optional[str],
    actor_id: str,
    actor_name: str,
    actor_lane: Optional[str],
    action: str,
    disclosed_fields: list[str],
) -> AuditLog:
    """Append an audit log entry containing ONLY metadata and field names (never field text).

    Fail-closed: raises HTTP 500 if persistence fails so caller never discloses data without audit.
    """
    try:
        entry = AuditLog(
            student_id=student_id,
            passport_id=passport_id,
            case_id=case_id,
            actor_id=actor_id,
            actor_name=actor_name,
            actor_lane=actor_lane,
            action=action,
            disclosed_fields_json=json.dumps(disclosed_fields),
            created_at=utcnow(),
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)
        return entry
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Audit logging failed; case details kept private.",
        ) from exc


def is_passport_active(passport: Optional[ConsentPassport], now: Optional[datetime] = None) -> bool:
    """Verify passport exists, is not revoked, and has not expired."""
    if passport is None:
        return False
    check_time = now or utcnow()
    if passport.revoked_at is not None:
        return False
    if normalize_utc(passport.expires_at) <= check_time:
        return False
    return True


def verify_staff_case_access(
    db: Session,
    staff_session: SessionInfo,
    case_id: str,
    *,
    require_trend: bool = False,
) -> AuthorizedCaseContext:
    """Single server-side consent guard for staff lists, details, charts, and case actions."""
    if staff_session.role != "staff" or staff_session.lane not in VALID_LANES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access ended or no longer available.",
        )

    case = db.query(Case).filter(Case.id == case_id).first()
    if case is None or case.lane != staff_session.lane:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access ended or no longer available.",
        )

    passport = db.query(ConsentPassport).filter(ConsentPassport.id == case.passport_id).first()
    if not is_passport_active(passport):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access ended or no longer available.",
        )

    grant = (
        db.query(ConsentGrant)
        .filter(ConsentGrant.passport_id == passport.id, ConsentGrant.lane == staff_session.lane)
        .first()
    )
    if grant is None or not (
        grant.allow_context or grant.allow_key_stressors or grant.allow_requested_support
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access ended or no longer available.",
        )

    if require_trend and not grant.allow_trend:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seven-day trend is not permitted for this lane.",
        )

    care_card = db.query(CareCard).filter(CareCard.id == case.care_card_id).first()
    if care_card is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access ended or no longer available.",
        )

    return AuthorizedCaseContext(
        case=case,
        care_card=care_card,
        passport=passport,
        grant=grant,
    )


def get_sanitized_trend_for_student(db: Session, student_id: str, max_day: int = 7) -> list[TrendPointOut]:
    """Load up to 7 days of aggregate signal trends (no raw chat text ever exists in DB)."""
    rows = (
        db.query(DailySignal)
        .filter(
            DailySignal.student_id == student_id,
            DailySignal.day_index >= 1,
            DailySignal.day_index <= max_day,
        )
        .order_by(DailySignal.day_index.asc())
        .all()
    )
    return [
        TrendPointOut(
            day_index=r.day_index,
            day_label=r.day_label,
            sleep_drift=r.sleep_drift,
            sentiment=r.sentiment,
            withdrawal=r.withdrawal,
            deadline_pressure=r.deadline_pressure,
            daily_points=r.daily_points,
            sustained_score=r.sustained_score,
            is_missing=r.is_missing,
        )
        for r in rows
    ]


def build_staff_case_summary(
    case: Case,
    care_card: CareCard,
    passport: ConsentPassport,
    grant: ConsentGrant,
    student_display_name: str,
) -> dict:
    """Build an allowlisted queue item dict (omitting unpermitted fields completely)."""
    fields = granted_field_names(grant, include_trend=True)
    summary = StaffCaseSummaryOut(
        case_id=case.id,
        reference_code=case.reference_code,
        student_display_name=student_display_name,
        lane=case.lane,
        lane_label=LANE_LABELS.get(case.lane, case.lane),
        status=case.status,
        consent_expires_at=to_iso_utc(passport.expires_at),
        scheduled_slot_label=case.scheduled_slot_label,
        granted_fields=fields,
        created_at=to_iso_utc(case.created_at),
        context=care_card.context if grant.allow_context else None,
        key_stressors=care_card.key_stressors if grant.allow_key_stressors else None,
        requested_support=care_card.requested_support if grant.allow_requested_support else None,
    )
    return summary.model_dump(exclude_none=True)


def build_staff_case_detail(
    db: Session,
    ctx: AuthorizedCaseContext,
    student_display_name: str,
) -> dict:
    """Build an allowlisted staff case detail dict (omitting unpermitted fields and trend)."""
    grant = ctx.grant
    card = ctx.care_card
    case = ctx.case

    trend_data = None
    if grant.allow_trend:
        trend_data = get_sanitized_trend_for_student(db, case.student_id, max_day=7)

    available_slot_rows = (
        db.query(StaffAvailabilitySlot)
        .filter(
            StaffAvailabilitySlot.lane == case.lane,
            StaffAvailabilitySlot.is_booked == False,  # noqa: E712
        )
        .order_by(StaffAvailabilitySlot.id.asc())
        .all()
    )
    available_slots = [
        StaffSlotOut(
            id=s.id,
            lane=s.lane,
            label=s.label,
            start_time=s.start_time,
            end_time=s.end_time,
        )
        for s in available_slot_rows
    ]
    suggested = available_slots[0] if (available_slots and not case.scheduled_slot_id) else None

    detail = StaffCaseDetailOut(
        case_id=case.id,
        reference_code=case.reference_code,
        student_display_name=student_display_name,
        lane=case.lane,
        lane_label=LANE_LABELS.get(case.lane, case.lane),
        status=case.status,
        assigned_staff_name=case.assigned_staff_name,
        consent_expires_at=to_iso_utc(ctx.passport.expires_at),
        granted_fields=granted_field_names(grant, include_trend=True),
        context=card.context if grant.allow_context else None,
        key_stressors=card.key_stressors if grant.allow_key_stressors else None,
        requested_support=card.requested_support if grant.allow_requested_support else None,
        trend=trend_data,
        suggested_slot=suggested,
        available_slots=available_slots,
        scheduled_slot_label=case.scheduled_slot_label,
    )
    return detail.model_dump(exclude_none=True)


def build_preview_projection(
    db: Session,
    *,
    student_id: str,
    lane: str,
    expires_at: datetime,
    context: str,
    key_stressors: str,
    requested_support: str,
    allow_context: bool,
    allow_key_stressors: bool,
    allow_requested_support: bool,
    allow_trend: bool,
) -> dict:
    """Build Step 3 student preview using the exact same field projection rules as staff detail."""
    fields = granted_field_names_from_flags(
        allow_context=allow_context,
        allow_key_stressors=allow_key_stressors,
        allow_requested_support=allow_requested_support,
        allow_trend=allow_trend,
        include_trend=True,
    )

    trend_data = get_sanitized_trend_for_student(db, student_id, max_day=7) if allow_trend else None

    preview = PreviewProjectionOut(
        lane=lane,
        lane_label=LANE_LABELS.get(lane, lane),
        consent_expires_at=to_iso_utc(expires_at),
        granted_fields=fields,
        context=context if allow_context else None,
        key_stressors=key_stressors if allow_key_stressors else None,
        requested_support=requested_support if allow_requested_support else None,
        trend=trend_data,
    )
    return preview.model_dump(exclude_none=True)
