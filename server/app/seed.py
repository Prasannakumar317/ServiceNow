"""Idempotent demo database seeder and reset script for PulseBridge."""

from sqlalchemy.orm import Session

from app.database import Base, SessionLocal, engine
from app.models import (
    AuditLog,
    CareCard,
    Case,
    ConsentGrant,
    ConsentPassport,
    CrisisPlan,
    DailySignal,
    DemoSession,
    StaffAvailabilitySlot,
    User,
)
from app.scoring import SignalObservation, score_timeline

DEMO_PERSONAS = [
    {
        "id": "student-maya",
        "display_name": "Maya Lin",
        "role": "student",
        "lane": None,
        "persona_key": "student_maya",
        "token": "demo-token-student-maya",
    },
    {
        "id": "student-liam",
        "display_name": "Liam Patel",
        "role": "student",
        "lane": None,
        "persona_key": "student_liam",
        "token": "demo-token-student-liam",
    },
    {
        "id": "staff-advising",
        "display_name": "Jordan Alvarez",
        "role": "staff",
        "lane": "academic_advising",
        "persona_key": "staff_advising",
        "token": "demo-token-staff-advising",
    },
    {
        "id": "staff-counseling",
        "display_name": "Dr. Priya Nair",
        "role": "staff",
        "lane": "counseling",
        "persona_key": "staff_counseling",
        "token": "demo-token-staff-counseling",
    },
    {
        "id": "staff-finaid",
        "display_name": "Elena Brooks",
        "role": "staff",
        "lane": "financial_aid",
        "persona_key": "staff_finaid",
        "token": "demo-token-staff-finaid",
    },
    {
        "id": "staff-peer",
        "display_name": "Samira Chen",
        "role": "staff",
        "lane": "peer_pod",
        "persona_key": "staff_peer",
        "token": "demo-token-staff-peer",
    },
]

MAYA_BASELINE_AND_WEEK: list[SignalObservation] = [
    # Synthetic prior 7-day baseline (days -6..0)
    SignalObservation(day_index=-6, day_label="B-6", sleep_drift=0, sentiment=0.4, withdrawal=0, deadline_pressure=0),
    SignalObservation(day_index=-5, day_label="B-5", sleep_drift=0, sentiment=0.5, withdrawal=0, deadline_pressure=0),
    SignalObservation(day_index=-4, day_label="B-4", sleep_drift=0, sentiment=0.3, withdrawal=0, deadline_pressure=0),
    SignalObservation(day_index=-3, day_label="B-3", sleep_drift=0, sentiment=0.4, withdrawal=0, deadline_pressure=0),
    SignalObservation(day_index=-2, day_label="B-2", sleep_drift=0, sentiment=0.3, withdrawal=0, deadline_pressure=0),
    SignalObservation(day_index=-1, day_label="B-1", sleep_drift=0, sentiment=0.4, withdrawal=0, deadline_pressure=0),
    SignalObservation(day_index=0, day_label="B0", sleep_drift=0, sentiment=0.4, withdrawal=0, deadline_pressure=0),
    # 7-day demo sequence: (sleep, sentiment, withdrawal, deadline)
    SignalObservation(day_index=1, day_label="Day 1", sleep_drift=0, sentiment=0.4, withdrawal=0, deadline_pressure=0),
    SignalObservation(day_index=2, day_label="Day 2", sleep_drift=0, sentiment=0.2, withdrawal=0, deadline_pressure=1),
    SignalObservation(day_index=3, day_label="Day 3", sleep_drift=1, sentiment=0.0, withdrawal=0, deadline_pressure=1),
    SignalObservation(day_index=4, day_label="Day 4", sleep_drift=2, sentiment=-0.5, withdrawal=1, deadline_pressure=2),
    SignalObservation(day_index=5, day_label="Day 5", sleep_drift=2, sentiment=-0.5, withdrawal=2, deadline_pressure=2),
    SignalObservation(day_index=6, day_label="Day 6", sleep_drift=2, sentiment=-0.5, withdrawal=1, deadline_pressure=2),
    SignalObservation(day_index=7, day_label="Day 7", sleep_drift=1, sentiment=0.0, withdrawal=1, deadline_pressure=1),
]

LIAM_WEEK: list[SignalObservation] = [
    SignalObservation(day_index=0, day_label="B0", sleep_drift=0, sentiment=0.3, withdrawal=0, deadline_pressure=0),
    SignalObservation(day_index=1, day_label="Day 1", sleep_drift=0, sentiment=0.3, withdrawal=0, deadline_pressure=1),
    SignalObservation(day_index=2, day_label="Day 2", sleep_drift=1, sentiment=0.1, withdrawal=0, deadline_pressure=1),
    SignalObservation(day_index=3, day_label="Day 3", sleep_drift=1, sentiment=-0.2, withdrawal=1, deadline_pressure=2),
    SignalObservation(day_index=4, day_label="Day 4", is_missing=True),
    SignalObservation(day_index=5, day_label="Day 5", sleep_drift=2, sentiment=-0.3, withdrawal=1, deadline_pressure=2),
    SignalObservation(day_index=6, day_label="Day 6", sleep_drift=1, sentiment=0.0, withdrawal=0, deadline_pressure=1),
    SignalObservation(day_index=7, day_label="Day 7", sleep_drift=0, sentiment=0.2, withdrawal=0, deadline_pressure=1),
]

SEED_SLOTS = [
    {
        "id": "slot-adv-1",
        "lane": "academic_advising",
        "label": "Tomorrow, 10:30 AM - 11:00 AM (Advising Room 204 / Video)",
        "start_time": "10:30",
        "end_time": "11:00",
    },
    {
        "id": "slot-adv-2",
        "lane": "academic_advising",
        "label": "Tomorrow, 2:00 PM - 2:30 PM (Video Check-In)",
        "start_time": "14:00",
        "end_time": "14:30",
    },
    {
        "id": "slot-coun-1",
        "lane": "counseling",
        "label": "Tomorrow, 11:15 AM - 11:45 AM (Wellness Intake / Video)",
        "start_time": "11:15",
        "end_time": "11:45",
    },
    {
        "id": "slot-coun-2",
        "lane": "counseling",
        "label": "Tomorrow, 3:30 PM - 4:00 PM (Student Care Suite 102)",
        "start_time": "15:30",
        "end_time": "16:00",
    },
    {
        "id": "slot-fin-1",
        "lane": "financial_aid",
        "label": "Tomorrow, 1:00 PM - 1:30 PM (Aid Drop-In Desk)",
        "start_time": "13:00",
        "end_time": "13:30",
    },
    {
        "id": "slot-fin-2",
        "lane": "financial_aid",
        "label": "Day After, 9:30 AM - 10:00 AM (Video)",
        "start_time": "09:30",
        "end_time": "10:00",
    },
    {
        "id": "slot-peer-1",
        "lane": "peer_pod",
        "label": "Tomorrow, 4:15 PM - 4:45 PM (Peer Commons / Chat)",
        "start_time": "16:15",
        "end_time": "16:45",
    },
    {
        "id": "slot-peer-2",
        "lane": "peer_pod",
        "label": "Day After, 12:00 PM - 12:30 PM (Peer Commons)",
        "start_time": "12:00",
        "end_time": "12:30",
    },
]


def seed_database(db: Session, *, reset_existing: bool = False) -> None:
    """Seed users, demo sessions, scored daily signals, and staff availability slots."""
    if reset_existing:
        db.query(AuditLog).delete()
        db.query(Case).delete()
        db.query(ConsentGrant).delete()
        db.query(ConsentPassport).delete()
        db.query(CareCard).delete()
        db.query(CrisisPlan).delete()
        db.query(DailySignal).delete()
        db.query(StaffAvailabilitySlot).delete()
        db.query(DemoSession).delete()
        db.query(User).delete()
        db.commit()

    # Users & DemoSessions
    for p in DEMO_PERSONAS:
        user = db.query(User).filter(User.id == p["id"]).first()
        if user is None:
            user = User(
                id=p["id"],
                display_name=p["display_name"],
                role=p["role"],
                lane=p["lane"],
                persona_key=p["persona_key"],
            )
            db.add(user)
            db.flush()

        session = db.query(DemoSession).filter(DemoSession.token == p["token"]).first()
        if session is None:
            db.add(DemoSession(token=p["token"], user_id=user.id))

    # Daily signals scored via the shared app scorer
    for student_id, obs_list in (
        ("student-maya", MAYA_BASELINE_AND_WEEK),
        ("student-liam", LIAM_WEEK),
    ):
        existing_count = db.query(DailySignal).filter(DailySignal.student_id == student_id).count()
        if existing_count == 0:
            scored = score_timeline(obs_list)
            for s in scored:
                db.add(
                    DailySignal(
                        student_id=student_id,
                        day_index=s.day_index,
                        day_label=s.day_label,
                        sleep_drift=s.sleep_drift,
                        sentiment=s.sentiment,
                        withdrawal=s.withdrawal,
                        deadline_pressure=s.deadline_pressure,
                        is_missing=s.is_missing,
                        daily_points=s.daily_points,
                        sustained_score=s.sustained_score,
                        tier=s.tier,
                        reason=s.reason,
                    )
                )

    # Seed staff availability slots
    for slot in SEED_SLOTS:
        existing_slot = db.query(StaffAvailabilitySlot).filter(StaffAvailabilitySlot.id == slot["id"]).first()
        if existing_slot is None:
            db.add(
                StaffAvailabilitySlot(
                    id=slot["id"],
                    lane=slot["lane"],
                    label=slot["label"],
                    start_time=slot["start_time"],
                    end_time=slot["end_time"],
                    is_booked=False,
                    booked_case_id=None,
                )
            )

    db.commit()


def run_cli_seed(reset: bool = True) -> None:
    """Create tables and seed the database."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, reset_existing=reset)
        print("PulseBridge database seeded successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    run_cli_seed(reset=True)
