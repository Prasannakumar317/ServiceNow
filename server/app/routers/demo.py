"""Demo-only reset and presenter metadata endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import DEMO_MODE, LANE_LABELS
from app.database import get_db
from app.seed import DEMO_PERSONAS, seed_database

router = APIRouter(prefix="/api/demo", tags=["demo"])


@router.get("/personas")
def list_demo_personas():
    """Return seeded demo personas for the presenter drawer."""
    if not DEMO_MODE:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Demo mode disabled.")
    return [
        {
            "persona_key": p["persona_key"],
            "display_name": p["display_name"],
            "role": p["role"],
            "lane": p["lane"],
            "lane_label": LANE_LABELS.get(p["lane"]) if p["lane"] else None,
        }
        for p in DEMO_PERSONAS
    ]


@router.post("/reset")
def reset_demo_state(db: Session = Depends(get_db)):
    """Reset the SQLite database to a fresh seeded synthetic run."""
    if not DEMO_MODE:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Demo mode disabled.")
    seed_database(db, reset_existing=True)
    return {"reset": True, "message": "Demo database reset to fresh 7-day seed state."}
