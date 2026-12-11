"""Server-side session authentication and role/lane resolution."""

from typing import Optional
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.config import LANE_LABELS
from app.database import get_db
from app.models import DemoSession, User
from app.schemas import SessionInfo


def resolve_session_from_token(db: Session, token: Optional[str]) -> SessionInfo:
    """Resolve user identity, role, and lane strictly on the server from DemoSession."""
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing session token.",
        )

    demo_session = db.query(DemoSession).filter(DemoSession.token == token).first()
    if demo_session is None or demo_session.user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token.",
        )

    user: User = demo_session.user
    return SessionInfo(
        token=demo_session.token,
        user_id=user.id,
        display_name=user.display_name,
        role=user.role,
        lane=user.lane,
        lane_label=LANE_LABELS.get(user.lane) if user.lane else None,
        persona_key=user.persona_key,
    )


def get_current_session(
    authorization: Optional[str] = Header(default=None),
    x_session_token: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> SessionInfo:
    """Extract Bearer token or X-Session-Token header and resolve session on server."""
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
    elif x_session_token:
        token = x_session_token.strip()

    return resolve_session_from_token(db, token)


def require_student_session(session: SessionInfo = Depends(get_current_session)) -> SessionInfo:
    """Ensure the caller is an authenticated student."""
    if session.role != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student session required.",
        )
    return session


def require_staff_session(session: SessionInfo = Depends(get_current_session)) -> SessionInfo:
    """Ensure the caller is an authenticated staff member with a valid lane."""
    if session.role != "staff" or not session.lane:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff lane session required.",
        )
    return session
