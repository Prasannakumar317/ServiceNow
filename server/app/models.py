"""SQLAlchemy ORM models for PulseBridge."""

from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    """Return current UTC timestamp as naive datetime for consistent SQLite storage."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    """Student or staff user account."""

    __tablename__ = "users"

    id = Column(String(64), primary_key=True)
    display_name = Column(String(128), nullable=False)
    role = Column(String(32), nullable=False)  # 'student' | 'staff'
    lane = Column(String(64), nullable=True)  # null for students; lane slug for staff
    persona_key = Column(String(64), unique=True, nullable=False)


class DemoSession(Base):
    """Server-side demo session token mapped to a seeded user identity and lane."""

    __tablename__ = "demo_sessions"

    token = Column(String(128), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User")


class DailySignal(Base):
    """Daily aggregated signals for a student (never stores raw chat text)."""

    __tablename__ = "daily_signals"
    __table_args__ = (UniqueConstraint("student_id", "day_index", name="uq_student_day"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    student_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    day_index = Column(Integer, nullable=False)  # -6..0 synthetic baseline, 1..7 demo timeline
    day_label = Column(String(32), nullable=False)
    sleep_drift = Column(Float, nullable=True)
    sentiment = Column(Float, nullable=True)
    withdrawal = Column(Float, nullable=True)
    deadline_pressure = Column(Float, nullable=True)
    is_missing = Column(Boolean, default=False, nullable=False)
    daily_points = Column(Float, nullable=True)
    sustained_score = Column(Float, default=0.0, nullable=False)
    tier = Column(Integer, default=1, nullable=False)
    reason = Column(Text, default="", nullable=False)


class CareCard(Base):
    """Student-approved three-line Care Card."""

    __tablename__ = "care_cards"
    __table_args__ = (UniqueConstraint("student_id", "idempotency_key", name="uq_card_idempotency"),)

    id = Column(String(64), primary_key=True)
    student_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    context = Column(Text, nullable=False)
    key_stressors = Column(Text, nullable=False)
    requested_support = Column(Text, nullable=False)
    selected_concerns_json = Column(Text, default="[]", nullable=False)
    idempotency_key = Column(String(128), nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    passport = relationship("ConsentPassport", back_populates="care_card", uselist=False)


class ConsentPassport(Base):
    """Consent passport governing expiry, revocation, and per-lane grants."""

    __tablename__ = "consent_passports"

    id = Column(String(64), primary_key=True)
    care_card_id = Column(String(64), ForeignKey("care_cards.id", ondelete="CASCADE"), nullable=False, unique=True)
    student_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    revoked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    care_card = relationship("CareCard", back_populates="passport")
    grants = relationship("ConsentGrant", back_populates="passport", cascade="all, delete-orphan")
    cases = relationship("Case", back_populates="passport", cascade="all, delete-orphan")


class ConsentGrant(Base):
    """Per-lane field allowlist for a ConsentPassport."""

    __tablename__ = "consent_grants"
    __table_args__ = (UniqueConstraint("passport_id", "lane", name="uq_passport_lane"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    passport_id = Column(String(64), ForeignKey("consent_passports.id", ondelete="CASCADE"), nullable=False)
    lane = Column(String(64), nullable=False)
    allow_context = Column(Boolean, default=False, nullable=False)
    allow_key_stressors = Column(Boolean, default=False, nullable=False)
    allow_requested_support = Column(Boolean, default=False, nullable=False)
    allow_trend = Column(Boolean, default=False, nullable=False)

    passport = relationship("ConsentPassport", back_populates="grants")


class StaffAvailabilitySlot(Base):
    """Seeded first-contact appointment availability per department lane."""

    __tablename__ = "staff_availability_slots"

    id = Column(String(64), primary_key=True)
    lane = Column(String(64), nullable=False)
    label = Column(String(128), nullable=False)
    start_time = Column(String(64), nullable=False)
    end_time = Column(String(64), nullable=False)
    is_booked = Column(Boolean, default=False, nullable=False)
    booked_case_id = Column(String(64), nullable=True)


class Case(Base):
    """Local ServiceNow-style routed case for a consented lane."""

    __tablename__ = "cases"
    __table_args__ = (UniqueConstraint("passport_id", "lane", name="uq_case_passport_lane"),)

    id = Column(String(64), primary_key=True)
    reference_code = Column(String(32), unique=True, nullable=False)
    care_card_id = Column(String(64), ForeignKey("care_cards.id", ondelete="CASCADE"), nullable=False)
    passport_id = Column(String(64), ForeignKey("consent_passports.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    lane = Column(String(64), nullable=False)
    status = Column(String(32), default="New", nullable=False)  # New | Contact scheduled | Closed
    assigned_staff_name = Column(String(128), nullable=False)
    scheduled_slot_id = Column(String(64), nullable=True)
    scheduled_slot_label = Column(String(128), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    passport = relationship("ConsentPassport", back_populates="cases")
    care_card = relationship("CareCard")
    student = relationship("User")


class AuditLog(Base):
    """Append-only disclosure & consent audit trail (never contains field contents)."""

    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    student_id = Column(String(64), nullable=False)
    passport_id = Column(String(64), nullable=False)
    case_id = Column(String(64), nullable=True)
    actor_id = Column(String(64), nullable=False)
    actor_name = Column(String(128), nullable=False)
    actor_lane = Column(String(64), nullable=True)
    action = Column(String(64), nullable=False)
    disclosed_fields_json = Column(Text, default="[]", nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)


class CrisisPlan(Base):
    """Optional student-authored Ulysses Contract for Tier 3 urgent help."""

    __tablename__ = "crisis_plans"

    id = Column(String(64), primary_key=True)
    student_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    enabled = Column(Boolean, default=True, nullable=False)
    authorized_action = Column(String(256), nullable=False)
    authorized_recipient = Column(String(128), nullable=False)
    notes = Column(Text, default="", nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)
