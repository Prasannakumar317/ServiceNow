"""Authentication and demo persona session endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_session
from app.config import DEMO_MODE, LANE_LABELS
from app.database import get_db
from app.models import DemoSession, User
from app.schemas import PersonaSwitchRequest, SessionInfo

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.get("/session", response_model=SessionInfo)
def get_active_session(session: SessionInfo = Depends(get_current_session)):
    """Return the server-resolved identity and lane for the caller's token."""
    return session


@router.post("/demo-switch", response_model=SessionInfo)
def switch_demo_persona(payload: PersonaSwitchRequest, db: Session = Depends(get_db)):
    """Demo-mode-only endpoint to retrieve the seeded session token for a chosen persona."""
    if not DEMO_MODE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo persona switcher is disabled outside demo mode.",
        )

    user = db.query(User).filter(User.persona_key == payload.persona_key).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unknown demo persona.",
        )

    demo_session = db.query(DemoSession).filter(DemoSession.user_id == user.id).first()
    if demo_session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No seeded session for persona.",
        )

    return SessionInfo(
        token=demo_session.token,
        user_id=user.id,
        display_name=user.display_name,
        role=user.role,
        lane=user.lane,
        lane_label=LANE_LABELS.get(user.lane) if user.lane else None,
        persona_key=user.persona_key,
    )
