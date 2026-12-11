"""Application configuration and constants for PulseBridge."""

from pathlib import Path
import os
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=False)

DEFAULT_DB_PATH = BASE_DIR / "pulsebridge.db"
DATABASE_URL = os.getenv("PULSEBRIDGE_DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH.as_posix()}")

DEMO_MODE = os.getenv("PULSEBRIDGE_DEMO_MODE", "true").lower() in ("1", "true", "yes")

VALID_LANES = (
    "academic_advising",
    "counseling",
    "financial_aid",
    "peer_pod",
)

LANE_LABELS = {
    "academic_advising": "Academic Advising",
    "counseling": "Counseling",
    "financial_aid": "Financial Aid",
    "peer_pod": "Peer Pod",
}

LANE_DEFAULT_STAFF = {
    "academic_advising": "Jordan Alvarez",
    "counseling": "Dr. Priya Nair",
    "financial_aid": "Elena Brooks",
    "peer_pod": "Samira Chen",
}

CASE_STATUSES = ("New", "Contact scheduled", "Closed")

# Configured crisis resources. Any unconfigured campus-specific line is explicitly labeled.
CRISIS_RESOURCES = [
    {
        "id": "campus-crisis-line",
        "title": "Campus After-Hours Crisis Support",
        "contact": "Unconfigured in local prototype",
        "configured": False,
        "availability": "Unconfigured — replace with your campus counseling 24/7 number before deployment.",
        "kind": "campus",
    },
    {
        "id": "campus-dean-on-call",
        "title": "Campus Care / Dean on Call",
        "contact": "Unconfigured in local prototype",
        "configured": False,
        "availability": "Unconfigured — connect to campus care office directory before deployment.",
        "kind": "campus",
    },
    {
        "id": "national-988",
        "title": "988 Suicide & Crisis Lifeline (US)",
        "contact": "Call or text 988 (official US national resource)",
        "configured": True,
        "availability": "External public service; PulseBridge does not place automatic calls or verify live wait times.",
        "kind": "regional",
    },
    {
        "id": "crisis-text-line",
        "title": "Crisis Text Line (US)",
        "contact": "Text HOME to 741741 (official US text resource)",
        "configured": True,
        "availability": "External public service; PulseBridge never sends automatic messages.",
        "kind": "regional",
    },
]
