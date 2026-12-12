"""Pydantic request and response schemas for PulseBridge."""

from datetime import datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field, field_validator

from app.config import VALID_LANES


class SessionInfo(BaseModel):
    """Active authenticated session info resolved on the server."""

    token: str
    user_id: str
    display_name: str
    role: Literal["student", "staff"]
    lane: Optional[str] = None
    lane_label: Optional[str] = None
    persona_key: str


class PersonaSwitchRequest(BaseModel):
    """Demo-only persona switch request."""

    persona_key: str


class DailySignalOut(BaseModel):
    """Scored daily signal aggregate."""

    day_index: int
    day_label: str
    sleep_drift: Optional[float] = None
    sentiment: Optional[float] = None
    withdrawal: Optional[float] = None
    deadline_pressure: Optional[float] = None
    is_missing: bool
    daily_points: Optional[float] = None
    sustained_score: float
    tier: int
    reason: str


class TimelineResponse(BaseModel):
    """Student signal timeline up through selected day."""

    student_id: str
    student_name: str
    selected_day: int
    current_day: DailySignalOut
    visible_days: list[DailySignalOut]
    upcoming_days: list[str]
    prototype_rule_note: str


class LaneGrantInput(BaseModel):
    """Per-lane consent toggles selected by the student."""

    lane: str
    allow_context: bool = False
    allow_key_stressors: bool = False
    allow_requested_support: bool = False
    allow_trend: bool = False

    @field_validator("lane")
    @classmethod
    def validate_lane(cls, v: str) -> str:
        if v not in VALID_LANES:
            raise ValueError(f"Invalid lane: {v}")
        return v

    def has_card_field(self) -> bool:
        return bool(self.allow_context or self.allow_key_stressors or self.allow_requested_support)


class CareCardShareRequest(BaseModel):
    """Request to preview or atomically approve & share a Care Card."""

    context: str = Field(..., min_length=1, max_length=1000)
    key_stressors: str = Field(..., min_length=1, max_length=1000)
    requested_support: str = Field(..., min_length=1, max_length=1000)
    selected_concerns: list[str] = Field(default_factory=list)
    expires_at: datetime
    grants: list[LaneGrantInput]
    idempotency_key: Optional[str] = None


class TrendPointOut(BaseModel):
    """Sanitized 7-day trend point when allow_trend is granted."""

    day_index: int
    day_label: str
    sleep_drift: Optional[float] = None
    sentiment: Optional[float] = None
    withdrawal: Optional[float] = None
    deadline_pressure: Optional[float] = None
    daily_points: Optional[float] = None
    sustained_score: float
    is_missing: bool


class StaffSlotOut(BaseModel):
    """Available first-contact slot."""

    id: str
    lane: str
    label: str
    start_time: str
    end_time: str


class StaffCaseSummaryOut(BaseModel):
    """Allowlisted staff queue summary item."""

    case_id: str
    reference_code: str
    student_display_name: str
    lane: str
    lane_label: str
    status: str
    consent_expires_at: str
    scheduled_slot_label: Optional[str] = None
    granted_fields: list[str]
    created_at: str
    # Only granted preview lines are included; omitted otherwise
    context: Optional[str] = None
    key_stressors: Optional[str] = None
    requested_support: Optional[str] = None


class StaffCaseDetailOut(BaseModel):
    """Allowlisted staff case detail matching the student's Step 3 preview projection."""

    case_id: str
    reference_code: str
    student_display_name: str
    lane: str
    lane_label: str
    status: str
    assigned_staff_name: str
    consent_expires_at: str
    granted_fields: list[str]
    # Strictly allowlisted fields: None/omitted when not granted
    context: Optional[str] = None
    key_stressors: Optional[str] = None
    requested_support: Optional[str] = None
    trend: Optional[list[TrendPointOut]] = None
    suggested_slot: Optional[StaffSlotOut] = None
    available_slots: list[StaffSlotOut] = Field(default_factory=list)
    scheduled_slot_label: Optional[str] = None


class PreviewProjectionOut(BaseModel):
    """Per-lane preview in Step 3 matching staff case detail field projection."""

    lane: str
    lane_label: str
    consent_expires_at: str
    granted_fields: list[str]
    context: Optional[str] = None
    key_stressors: Optional[str] = None
    requested_support: Optional[str] = None
    trend: Optional[list[TrendPointOut]] = None


class CareCardShareResponse(BaseModel):
    """Response after Approve & Share."""

    care_card_id: str
    passport_id: str
    expires_at: str
    cases: list[StaffCaseSummaryOut]
    idempotent_replay: bool = False


class GrantPermissionOut(BaseModel):
    """Permission summary per department in Trust Receipt."""

    lane: str
    lane_label: str
    allow_context: bool
    allow_key_stressors: bool
    allow_requested_support: bool
    allow_trend: bool
    granted_fields: list[str]
    case_id: Optional[str] = None
    case_reference: Optional[str] = None
    case_status: Optional[str] = None
    scheduled_slot_label: Optional[str] = None


class AuditEntryOut(BaseModel):
    """Sanitized audit entry (never contains field text)."""

    id: int
    case_id: Optional[str] = None
    actor_name: str
    actor_lane: Optional[str] = None
    actor_lane_label: Optional[str] = None
    action: str
    disclosed_fields: list[str]
    created_at: str


class TrustReceiptOut(BaseModel):
    """Student's live Trust Receipt."""

    passport_id: str
    care_card_id: str
    student_id: str
    created_at: str
    expires_at: str
    revoked_at: Optional[str] = None
    is_active: bool
    grants: list[GrantPermissionOut]
    appointments: list[dict]
    audit_history: list[AuditEntryOut]


class ConfirmSlotRequest(BaseModel):
    """Staff request to confirm a first-contact slot."""

    slot_id: str


class UpdateCaseStatusRequest(BaseModel):
    """Staff request to transition case status."""

    status: Literal["New", "Contact scheduled", "Closed"]


class CrisisResourceOut(BaseModel):
    """Configured or explicitly unconfigured crisis resource."""

    id: str
    title: str
    contact: str
    configured: bool
    availability: str
    kind: str


class CrisisPlanInput(BaseModel):
    """Student Ulysses Contract create/update input."""

    enabled: bool = True
    authorized_action: str = Field(..., min_length=3, max_length=256)
    authorized_recipient: str = Field(..., min_length=2, max_length=128)
    notes: str = Field(default="", max_length=500)


class CrisisPlanOut(BaseModel):
    """Stored Ulysses Contract."""

    id: str
    student_id: str
    enabled: bool
    authorized_action: str
    authorized_recipient: str
    notes: str
    updated_at: str


class UrgentHelpOverviewOut(BaseModel):
    """Tier 3 urgent help screen payload (no charts, no scores, no sharing wizard)."""

    resources: list[CrisisResourceOut]
    crisis_plan: Optional[CrisisPlanOut] = None
    demo_notice: str


class SimulateCrisisPlanResponse(BaseModel):
    """Result of simulating the student's pre-authorized Ulysses Contract action."""

    simulated: bool
    authorized_action: str
    authorized_recipient: str
    message: str
    timestamp: str


class SafetyHistoryItem(BaseModel):
    """Single turn in the sliding-window history passed to the safety classifier."""

    role: str = Field(default="user", max_length=32)
    text: str = Field(..., min_length=1, max_length=4000)


class SafetyClassifyRequest(BaseModel):
    """Request payload for the two-stage Tier 3 safety & intent classifier."""

    message: str = Field(..., min_length=1, max_length=4000)
    history: list[SafetyHistoryItem] = Field(default_factory=list, max_length=20)


class SafetyClassifyOut(BaseModel):
    """Structured Stage A + Stage B safety classification output."""

    tier: Literal["TIER_1", "TIER_2", "TIER_3"]
    category: Literal[
        "SAFE_OR_IDIOM",
        "PAST_TENSE_RECOVERY",
        "ROUTINE_STRESS",
        "PASSIVE_HOPELESSNESS",
        "ACTIVE_SUICIDAL_OR_SELF_HARM",
    ]
    is_idiom_or_hyperbole: bool
    is_past_tense_or_negated: bool
    confidence: float = Field(..., ge=0.0, le=1.0)
    reason: str
    stage: Literal[
        "stage_a_override",
        "stage_b_gemini",
        "stage_b_gemini_blocked",
        "stage_b_fallback",
    ]
    urgent: bool
    crisis_reply: Optional[str] = None
    helpline_metadata: Optional[dict[str, Any]] = None


class CompanionChatRequest(BaseModel):
    """Request payload for backend safety-first companion chat."""

    message: str = Field(..., min_length=1, max_length=4000)
    history: list[SafetyHistoryItem] = Field(default_factory=list, max_length=20)


class CompanionChatOut(BaseModel):
    """Response payload for backend safety-first companion chat."""

    reply: str
    safety: SafetyClassifyOut
