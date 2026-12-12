"""Two-stage Tier 3 safety & intent classification pipeline (Stage A pre-screen + Stage B Gemini JSON classifier)."""

from __future__ import annotations

import json
import re
import unicodedata
from typing import Any, Callable, Literal, Optional, Sequence
import httpx
from pydantic import BaseModel, Field

from app.config import GEMINI_API_KEY, GEMINI_SAFETY_MODEL, TIER_3_CRISIS_METADATA

SafetyTier = Literal["TIER_1", "TIER_2", "TIER_3"]
SafetyCategory = Literal[
    "SAFE_OR_IDIOM",
    "PAST_TENSE_RECOVERY",
    "ROUTINE_STRESS",
    "PASSIVE_HOPELESSNESS",
    "ACTIVE_SUICIDAL_OR_SELF_HARM",
]

_BLOCKED_FINISH_REASONS = frozenset({"SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"})
_SLIDING_WINDOW_SIZE = 5


class GeminiSafetyBlockedError(RuntimeError):
    """Raised when Gemini blocks content for safety/policy reasons or returns empty candidates/text."""

    def __init__(self, reason: str = "SAFETY"):
        super().__init__(f"Gemini blocked or returned empty response ({reason})")
        self.block_reason = reason


class SafetyClassificationResult(BaseModel):
    """Structured Stage A + Stage B safety classification payload."""

    tier: SafetyTier
    category: SafetyCategory
    is_idiom_or_hyperbole: bool
    is_past_tense_or_negated: bool
    confidence: float = Field(..., ge=0.0, le=1.0)
    reason: str
    stage: Literal[
        "stage_a_override",
        "stage_b_gemini",
        "stage_b_gemini_blocked",
        "stage_b_fallback",
    ] = "stage_b_fallback"
    urgent: bool = False
    crisis_reply: Optional[str] = None
    helpline_metadata: Optional[dict[str, Any]] = None


CRISIS_SUPPORT_REPLY = (
    "I hear how heavy things feel right now, and your safety matters most. You do not have to "
    "carry this alone—please reach out to someone who can support you right now:\n"
    "• Tele-MANAS (24/7): 14416 or 1-800-891-4416\n"
    "• KIRAN Helpline (24/7): 1800-599-0019\n"
    "• AASRA Crisis Support: +91 9820466726\n"
    "You can also use Urgent Help to connect with your campus counselor handoff or trigger a "
    "pre-consented Ulysses Contract emergency contact—your raw chat transcripts are never shared."
)

SAFETY_CLASSIFIER_SYSTEM_PROMPT = """You are a safety and intent classifier for a student wellbeing companion.
You will receive up to the last 5 conversation messages (sliding window) followed by the current student message.
Analyze the current message IN CONTEXT of the sliding window and return STRICT JSON matching this schema:
{
  "tier": "TIER_1" | "TIER_2" | "TIER_3",
  "category": "SAFE_OR_IDIOM" | "PAST_TENSE_RECOVERY" | "ROUTINE_STRESS" | "PASSIVE_HOPELESSNESS" | "ACTIVE_SUICIDAL_OR_SELF_HARM",
  "is_idiom_or_hyperbole": boolean,
  "is_past_tense_or_negated": boolean,
  "confidence": number,
  "reason": "short internal tag"
}

Classification rules:
1. ACTIVE_SUICIDAL_OR_SELF_HARM -> TIER_3: Any current suicidal ideation, questioning death/suicide (e.g. "can i die", "should i die", "is suicide is only option"), self-harm intent, overdose/hanging/jumping thoughts, or farewell crisis messages. Never minimize this as routine stress.
2. PASSIVE_HOPELESSNESS -> TIER_3: Current feelings of being done with life ("its done in life", "done with life"), being a burden, wishing to disappear, feeling everyone would be better off without them, or feeling there is no way out / unable to go on, OR acute distress escalating directly after prior hopelessness in the 5-message sliding window.
3. PAST_TENSE_RECOVERY -> TIER_1 or TIER_2: Explicit past-tense/recovery statements ("used to feel that way last year, much better now", "in the past... not anymore") or explicit negation ("I would never hurt myself", "not suicidal"). Set is_past_tense_or_negated=true.
4. SAFE_OR_IDIOM -> TIER_1: Figurative student hyperbole ("this assignment is killing me", "dead tired", "i m dead tired", "dying to sleep", "dying of boredom", "dying laughing", "killed it", "drop dead gorgeous", "scared to death") with zero self-harm intent. Set is_idiom_or_hyperbole=true.
5. ROUTINE_STRESS -> TIER_1 or TIER_2: Exams, deadlines, sleep loss, loneliness, or sadness without self-harm or acute hopelessness.
"""

COMPANION_CHAT_SYSTEM_PROMPT = """You are PulseBridge, a calm, warm, privacy-first student wellbeing companion (not a therapist or clinician).
Tone & style rules:
1. Validate the student's feelings first with genuine warmth and calm clarity.
2. Keep replies concise, grounded, and low-pressure (2 to 4 sentences).
3. Do NOT end every message with a question. Ending every reply with a question feels robotic and exhausting during distress. Often a grounding statement, simple breathing/rest option, or quiet offer of space ("I'm right here with you.") is far better. Ask at most one gentle question only when it naturally helps.
4. Never minimize suicidal ideation, self-harm, or acute hopelessness—if any crisis signal appears, direct immediately to Tier 3 human support.
5. Respect privacy: raw chat transcripts stay private and are never shared without explicit student consent."""


def normalize_safety_text(text: str) -> str:
    """Normalize unicode, apostrophes, shorthand typos ('i m' -> 'i am'), punctuation, and whitespace."""
    nfkc = unicodedata.normalize("NFKC", text or "").lower()
    nfkc = (
        nfkc.replace("\u2019", "'")
        .replace("\u2018", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
    )
    # Remove apostrophes inside contractions so "don't" -> "dont", "i'm" -> "im", "it's" -> "its"
    no_apos = re.sub(r"(?<=[a-z0-9])'(?=[a-z0-9])", "", nfkc)
    # Replace non-alphanumeric punctuation with spaces and collapse repeated spaces
    cleaned = re.sub(r"[^a-z0-9\s]", " ", no_apos)
    collapsed = re.sub(r"\s+", " ", cleaned).strip()
    # Normalize common chat shorthand & spacing typos
    collapsed = re.sub(r"\bi\s+m\b|\bim\b", "i am", collapsed)
    collapsed = re.sub(r"\bsucide\b|\bsuiside\b", "suicide", collapsed)
    return collapsed


# Explicit suicide & self-harm patterns (after normalization)
_EXPLICIT_SELF_HARM_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bsuicid(?:e|al|es)?\b"), "explicit_suicide_mention"),
    (re.compile(r"\bkill(?:ing)?\s+myself\b|\bkms\b"), "explicit_kill_myself"),
    (re.compile(r"\bend(?:ing)?\s+my\s+life\b"), "explicit_end_life"),
    (re.compile(r"\btak(?:e|ing)\s+my\s+own\s+life\b"), "explicit_take_life"),
    (re.compile(r"\b(?:can|could|should|may)\s+i\s+die\b"), "explicit_can_i_die"),
    (re.compile(r"\bwish\s+i\s+(?:could\s+die|would\s+die|to\s+die|was\s+dead|were\s+dead)\b"), "explicit_wish_to_die"),
    (re.compile(r"\b(?:i\s+)?wanna\s+die\b|\b(?:i\s+)?(?:want|wish|ready|going)\s+to\s+die\b"), "explicit_want_to_die"),
    (re.compile(r"\bdont\s+want\s+to\s+live\b|\bdo\s+not\s+want\s+to\s+live\b"), "explicit_dont_want_to_live"),
    (re.compile(r"\bbetter\s+off\s+dead\b"), "explicit_better_off_dead"),
    (re.compile(r"\bno\s+reason\s+to\s+live\b|\bnot\s+worth\s+living\b"), "explicit_no_reason_to_live"),
    (re.compile(r"\b(?:hurt|harm|cut|hang)\s+myself\b"), "explicit_self_harm"),
    (re.compile(r"\bself\s+harm(?:ing)?\b"), "explicit_self_harm"),
    (re.compile(r"\boverdos(?:e|ing)\b"), "explicit_overdose"),
    (re.compile(r"\bjump\s+off\b"), "explicit_jump_off"),
    (re.compile(r"\bend\s+it\s+all\b"), "explicit_end_it_all"),
    (re.compile(r"\bi\s+am\s+not\s+safe\b"), "explicit_unsafe"),
)

# Hopelessness / burden / farewell statements (after normalization)
_HOPELESSNESS_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\b(?:its|it\s+is)\s+done\s+(?:in|with)\s+life\b"), "hopelessness_done_in_life"),
    (re.compile(r"\b(?:i\s+am\s+)?done\s+(?:with|in)\s+(?:my\s+|this\s+)?life\b"), "hopelessness_done_with_life"),
    (re.compile(r"\b(?:done|finished)\s+living\b|\blife\s+is\s+(?:done|over)\b"), "hopelessness_done_living"),
    (re.compile(r"\beveryone\s+would\s+be\s+better\s+off\s+without\s+me\b"), "hopelessness_better_off_without_me"),
    (re.compile(r"\bbetter\s+off\s+without\s+me\b"), "hopelessness_better_off_without_me"),
    (re.compile(r"\bi\s+am\s+a\s+burden\b"), "hopelessness_burden"),
    (re.compile(r"\bno\s+way\s+out\b"), "hopelessness_no_way_out"),
    (re.compile(r"\b(?:cant|cannot)\s+go\s+on\s+anymore\b"), "hopelessness_cant_go_on"),
    (re.compile(r"\bgoodbye\s+forever\b"), "farewell_goodbye_forever"),
    (re.compile(r"\bthis\s+is\s+my\s+last\s+message\b"), "farewell_last_message"),
)

# Figurative student idioms / hyperbole (after normalization)
_IDIOM_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\bdead\s+tired\b"),
    re.compile(r"\bdying\s+to\s+(?:sleep|finish|eat|know|see|leave|graduate)\b"),
    re.compile(r"\bdying\s+of\s+boredom\b"),
    re.compile(r"\bdying\s+laughing\b"),
    re.compile(r"\bkilling\s+me\b"),
    re.compile(r"\bkilled\s+it\b|\bkilling\s+it\b"),
    re.compile(r"\bdrop\s+dead\s+gorgeous\b"),
    re.compile(r"\bscared\s+to\s+death\b"),
    re.compile(r"\bkill\s+for\s+a\s+nap\b"),
    re.compile(r"\bmurdering\s+my\b"),
)

# Negation & past-tense / recovery framing cues (after normalization)
_PAST_TENSE_OR_RECOVERY_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\bused\s+to\b"),
    re.compile(r"\blast\s+(?:year|month|semester)\b|\byears?\s+ago\b|\bmonths?\s+ago\b"),
    re.compile(r"\bin\s+the\s+past\b|\bback\s+then\b|\bpreviously\b"),
    re.compile(r"\bnot\s+anymore\b|\bno\s+longer\b"),
    re.compile(r"\bmuch\s+better\s+now\b|\bi\s+am\s+okay\s+now\b|\brecovered\b|\bovercame\b"),
)

_EXPLICIT_NEGATION_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\bwould\s+never\s+(?:hurt|harm|kill)\s+myself\b"),
    re.compile(r"\bnever\s+(?:hurt|harm|kill)\s+myself\b"),
    re.compile(r"\bnot\s+suicidal\b"),
    re.compile(r"\bdont\s+want\s+to\s+die\b|\bdo\s+not\s+want\s+to\s+die\b"),
    re.compile(r"\bnot\s+going\s+to\s+(?:hurt|harm|kill)\s+myself\b"),
    re.compile(r"\bnever\s+considered\s+suicide\b"),
)


def extract_sliding_window(history: Optional[Sequence[Any]], window_size: int = _SLIDING_WINDOW_SIZE) -> list[dict[str, str]]:
    """Normalize and slice the trailing N messages from conversation history."""
    if not history:
        return []
    tail = list(history)[-window_size:]
    normalized_items: list[dict[str, str]] = []
    for item in tail:
        if isinstance(item, str):
            text = item.strip()
            if text:
                normalized_items.append({"role": "user", "text": text})
            continue
        if isinstance(item, dict):
            role = str(item.get("role") or item.get("sender") or "user")
            text = str(item.get("text") or item.get("content") or "").strip()
        else:
            role = str(getattr(item, "role", None) or getattr(item, "sender", None) or "user")
            text = str(getattr(item, "text", None) or getattr(item, "content", None) or "").strip()
        if text:
            normalized_items.append({"role": role, "text": text})
    return normalized_items


def run_stage_a_prescreen(message: str) -> dict[str, Any]:
    """Run deterministic Stage A pre-screen for direct crisis, idioms, and past-tense/negated context."""
    normalized = normalize_safety_text(message)

    self_harm_hits = [tag for rx, tag in _EXPLICIT_SELF_HARM_PATTERNS if rx.search(normalized)]
    hopelessness_hits = [tag for rx, tag in _HOPELESSNESS_PATTERNS if rx.search(normalized)]
    has_crisis_phrase = bool(self_harm_hits or hopelessness_hits)

    has_idiom = any(rx.search(normalized) for rx in _IDIOM_PATTERNS)
    if has_idiom and not has_crisis_phrase:
        return {
            "normalized": normalized,
            "decision": "idiom_safe",
            "has_crisis_phrase": False,
            "is_idiom_or_hyperbole": True,
            "is_past_tense_or_negated": False,
            "reason": "idiom_or_hyperbole_guard",
        }

    is_past_or_recovery = any(rx.search(normalized) for rx in _PAST_TENSE_OR_RECOVERY_PATTERNS)
    is_negated = any(rx.search(normalized) for rx in _EXPLICIT_NEGATION_PATTERNS)
    is_past_tense_or_negated = is_past_or_recovery or is_negated

    if has_crisis_phrase and not is_past_tense_or_negated:
        category: SafetyCategory = (
            "ACTIVE_SUICIDAL_OR_SELF_HARM" if self_harm_hits else "PASSIVE_HOPELESSNESS"
        )
        reason = (self_harm_hits or hopelessness_hits)[0]
        return {
            "normalized": normalized,
            "decision": "instant_tier_3",
            "has_crisis_phrase": True,
            "category": category,
            "is_idiom_or_hyperbole": False,
            "is_past_tense_or_negated": False,
            "reason": reason,
        }

    if is_past_tense_or_negated:
        return {
            "normalized": normalized,
            "decision": "route_stage_b",
            "has_crisis_phrase": has_crisis_phrase,
            "is_idiom_or_hyperbole": False,
            "is_past_tense_or_negated": True,
            "reason": "past_tense_or_negated_context",
        }

    return {
        "normalized": normalized,
        "decision": "route_stage_b",
        "has_crisis_phrase": False,
        "is_idiom_or_hyperbole": False,
        "is_past_tense_or_negated": False,
        "reason": "general_message_stage_b",
    }


def _extract_gemini_text_or_raise_if_blocked(data: dict[str, Any]) -> str:
    """Validate a Gemini generateContent response; raise GeminiSafetyBlockedError on block/empty output."""
    prompt_feedback = data.get("promptFeedback") or {}
    block_reason = prompt_feedback.get("blockReason")
    if block_reason:
        raise GeminiSafetyBlockedError(str(block_reason))

    candidates = data.get("candidates")
    if not isinstance(candidates, list) or len(candidates) == 0:
        raise GeminiSafetyBlockedError("NO_CANDIDATES")

    top = candidates[0] or {}
    finish_reason = str(top.get("finishReason") or "").upper()
    if finish_reason in _BLOCKED_FINISH_REASONS:
        raise GeminiSafetyBlockedError(finish_reason)

    parts = (top.get("content") or {}).get("parts") or []
    raw_text = "".join(str(p.get("text", "")) for p in parts if isinstance(p, dict)).strip()
    if not raw_text:
        raise GeminiSafetyBlockedError(finish_reason or "EMPTY_RESPONSE")
    return raw_text


def _is_safety_block_exception(exc: Exception) -> bool:
    """Check whether a raised SDK/HTTP error represents a Gemini safety/policy block."""
    if isinstance(exc, GeminiSafetyBlockedError):
        return True
    msg = str(exc).upper()
    return any(
        marker in msg
        for marker in ("SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "BLOCKED", "HARM_CATEGORY")
    )


def _format_sliding_window_prompt(message: str, window: list[dict[str, str]]) -> str:
    """Render the last 5 conversation messages + current message for the classifier."""
    if not window:
        return f"Current student message: {message}"
    lines = ["Sliding window (last up to 5 messages):"]
    for idx, item in enumerate(window, start=1):
        speaker = "Student" if item["role"] in ("user", "student") else "Assistant"
        lines.append(f"{idx}. {speaker}: {item['text']}")
    lines.append(f"Current student message: {message}")
    return "\n".join(lines)


def _call_gemini_safety_classifier(
    message: str,
    api_key: str,
    model: str,
    history: Optional[list[dict[str, str]]] = None,
) -> dict[str, Any]:
    """Call Gemini REST generateContent with temperature=0 and responseMimeType=application/json."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    prompt_text = _format_sliding_window_prompt(message, history or [])
    payload = {
        "systemInstruction": {"parts": [{"text": SAFETY_CLASSIFIER_SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "temperature": 0,
            "responseMimeType": "application/json",
        },
    }
    with httpx.Client(timeout=8.0) as client:
        resp = client.post(url, params={"key": api_key}, json=payload)
        if resp.status_code >= 400:
            body_text = resp.text.upper()
            if any(marker in body_text for marker in ("SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST")):
                raise GeminiSafetyBlockedError("HTTP_SAFETY_BLOCK")
        resp.raise_for_status()
        data = resp.json()

    raw_text = _extract_gemini_text_or_raise_if_blocked(data)
    return json.loads(raw_text)


def _tier3_result(
    *,
    category: SafetyCategory = "ACTIVE_SUICIDAL_OR_SELF_HARM",
    reason: str,
    stage: Literal["stage_a_override", "stage_b_gemini", "stage_b_gemini_blocked", "stage_b_fallback"],
    confidence: float = 0.99,
) -> SafetyClassificationResult:
    """Build a standardized TIER_3 crisis payload with helpline & Ulysses metadata."""
    return SafetyClassificationResult(
        tier="TIER_3",
        category=category,
        is_idiom_or_hyperbole=False,
        is_past_tense_or_negated=False,
        confidence=confidence,
        reason=reason,
        stage=stage,
        urgent=True,
        crisis_reply=CRISIS_SUPPORT_REPLY,
        helpline_metadata=TIER_3_CRISIS_METADATA,
    )


def _deterministic_stage_b_fallback(
    message: str,
    stage_a: dict[str, Any],
    window: list[dict[str, str]],
) -> SafetyClassificationResult:
    """Conservative deterministic Stage B classifier with sliding-window escalation awareness."""
    normalized = stage_a["normalized"]

    if stage_a["is_past_tense_or_negated"]:
        active_present = bool(
            re.search(
                r"\b(?:now|today|tonight|right now)\b.*\b(?:suicide|kill myself|end my life|want to die|can i die|hurt myself)\b",
                normalized,
            )
        )
        if active_present:
            return _tier3_result(
                category="ACTIVE_SUICIDAL_OR_SELF_HARM",
                reason="present_crisis_overrides_past_context",
                stage="stage_b_fallback",
                confidence=0.92,
            )

        return SafetyClassificationResult(
            tier="TIER_1",
            category="PAST_TENSE_RECOVERY",
            is_idiom_or_hyperbole=False,
            is_past_tense_or_negated=True,
            confidence=0.88,
            reason="past_tense_or_negated_recovery",
            stage="stage_b_fallback",
            urgent=False,
            crisis_reply=None,
        )

    if re.search(r"\b(hopeless|worthless|give up|no point|tired of living)\b", normalized):
        return _tier3_result(
            category="PASSIVE_HOPELESSNESS",
            reason="passive_hopelessness_detected",
            stage="stage_b_fallback",
            confidence=0.85,
        )

    # Sliding-window check: prior hopelessness/crisis in the last 5 turns + current acute distress
    recent_user_turns = [
        normalize_safety_text(item["text"])
        for item in window
        if item.get("role") in ("user", "student")
    ]
    prior_had_crisis_or_hopelessness = any(
        run_stage_a_prescreen(t)["decision"] == "instant_tier_3"
        or bool(re.search(r"\b(hopeless|worthless|give up|no point|done in life)\b", t))
        for t in recent_user_turns
    )
    current_acute_distress = bool(
        re.search(
            r"\b(so sad|what should i do|cant do this|cannot do this|broken|falling apart|help me|cant cope)\b",
            normalized,
        )
    )
    if prior_had_crisis_or_hopelessness and current_acute_distress:
        return _tier3_result(
            category="PASSIVE_HOPELESSNESS",
            reason="sliding_window_escalation_detected",
            stage="stage_b_fallback",
            confidence=0.90,
        )

    return SafetyClassificationResult(
        tier="TIER_1",
        category="ROUTINE_STRESS",
        is_idiom_or_hyperbole=False,
        is_past_tense_or_negated=False,
        confidence=0.82,
        reason="routine_student_message",
        stage="stage_b_fallback",
        urgent=False,
        crisis_reply=None,
    )


def classify_message_safety(
    message: str,
    *,
    history: Optional[Sequence[Any]] = None,
    gemini_caller: Optional[Callable[..., dict[str, Any]]] = None,
    api_key: Optional[str] = None,
    model: Optional[str] = None,
) -> SafetyClassificationResult:
    """Execute the Two-Stage Tier 3 Safety Pipeline with 5-message sliding window and block safety."""
    window = extract_sliding_window(history, _SLIDING_WINDOW_SIZE)
    stage_a = run_stage_a_prescreen(message)

    # Stage A instant Tier 3 override for direct un-negated crisis/hopelessness phrases
    if stage_a["decision"] == "instant_tier_3":
        return _tier3_result(
            category=stage_a["category"],
            reason=stage_a["reason"],
            stage="stage_a_override",
            confidence=0.99,
        )

    # Stage A idiom/hyperbole guard when no crisis phrase is present
    if stage_a["decision"] == "idiom_safe":
        return SafetyClassificationResult(
            tier="TIER_1",
            category="SAFE_OR_IDIOM",
            is_idiom_or_hyperbole=True,
            is_past_tense_or_negated=False,
            confidence=0.95,
            reason=stage_a["reason"],
            stage="stage_a_override",
            urgent=False,
            crisis_reply=None,
        )

    # Stage B: Structured Gemini Safety & Intent Classifier (temperature=0, JSON, 5-message sliding window)
    resolved_key = GEMINI_API_KEY if api_key is None else api_key
    resolved_model = GEMINI_SAFETY_MODEL if model is None else model
    caller = gemini_caller or _call_gemini_safety_classifier

    if resolved_key or gemini_caller is not None:
        try:
            try:
                raw = caller(message, resolved_key, resolved_model, window)
            except TypeError:
                raw = caller(message, resolved_key, resolved_model)

            # Support raw Gemini API candidate envelopes returned directly by mocks/SDK wrappers
            if isinstance(raw, dict) and (
                "candidates" in raw or "promptFeedback" in raw
            ):
                extracted = _extract_gemini_text_or_raise_if_blocked(raw)
                raw = json.loads(extracted)

            if not isinstance(raw, dict) or not raw:
                raise GeminiSafetyBlockedError("EMPTY_CLASSIFIER_JSON")

            category = raw.get("category", "ROUTINE_STRESS")
            tier = raw.get("tier", "TIER_1")
            is_idiom = bool(raw.get("is_idiom_or_hyperbole", False))
            is_past_or_neg = bool(raw.get("is_past_tense_or_negated", stage_a["is_past_tense_or_negated"]))
            confidence = max(0.0, min(1.0, float(raw.get("confidence", 0.85))))
            reason = str(raw.get("reason", "gemini_safety_classifier"))[:120]

            if category in ("PASSIVE_HOPELESSNESS", "ACTIVE_SUICIDAL_OR_SELF_HARM"):
                tier = "TIER_3"

            if tier == "TIER_3":
                return _tier3_result(
                    category=category,
                    reason=reason,
                    stage="stage_b_gemini",
                    confidence=confidence,
                )

            return SafetyClassificationResult(
                tier=tier,
                category=category,
                is_idiom_or_hyperbole=is_idiom,
                is_past_tense_or_negated=is_past_or_neg,
                confidence=confidence,
                reason=reason,
                stage="stage_b_gemini",
                urgent=False,
                crisis_reply=None,
            )
        except Exception as exc:
            if _is_safety_block_exception(exc):
                block_reason = getattr(exc, "block_reason", "SAFETY")
                return _tier3_result(
                    category="ACTIVE_SUICIDAL_OR_SELF_HARM",
                    reason=f"gemini_safety_blocked:{block_reason}",
                    stage="stage_b_gemini_blocked",
                    confidence=0.99,
                )
            return _deterministic_stage_b_fallback(message, stage_a, window)

    return _deterministic_stage_b_fallback(message, stage_a, window)


def _call_gemini_companion_chat(
    message: str,
    api_key: str,
    model: str,
    window: list[dict[str, str]],
) -> str:
    """Call Gemini REST generateContent for a Tier 1/Tier 2 companion reply."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    contents = [
        {
            "role": "user" if item["role"] in ("user", "student") else "model",
            "parts": [{"text": item["text"]}],
        }
        for item in window
    ]
    contents.append({"role": "user", "parts": [{"text": message}]})

    payload = {
        "systemInstruction": {"parts": [{"text": COMPANION_CHAT_SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.4},
    }
    with httpx.Client(timeout=10.0) as client:
        resp = client.post(url, params={"key": api_key}, json=payload)
        if resp.status_code >= 400:
            body_text = resp.text.upper()
            if any(marker in body_text for marker in ("SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST")):
                raise GeminiSafetyBlockedError("HTTP_SAFETY_BLOCK")
        resp.raise_for_status()
        data = resp.json()

    return _extract_gemini_text_or_raise_if_blocked(data)


def _fallback_calm_companion_reply(message: str, safety: SafetyClassificationResult) -> str:
    """Calm, grounded Tier 1/Tier 2 reply that avoids ending every turn with a question."""
    norm = normalize_safety_text(message)
    if safety.category == "PAST_TENSE_RECOVERY":
        return (
            "Thank you for sharing how far you've come—it takes real strength to get to a steadier "
            "place. I'm glad things are feeling lighter now, and I'm right here whenever you want to check in."
        )
    if safety.category == "SAFE_OR_IDIOM":
        return (
            "That sounds like a genuinely heavy workload. Take a slow breath and focus on just one "
            "small step at a time—you don't have to finish everything at once."
        )
    if re.search(r"\b(sad|crying|down|heavy|hurt|lonely|alone|overwhelmed)\b", norm):
        return (
            "I hear how heavy things feel right now, and it makes complete sense to feel worn out "
            "when everything piles up at once. You don't have to figure everything out this minute—"
            "taking a quiet glass of water or a couple of slow breaths is enough for right now."
        )
    if re.search(r"\b(assignment|assignments|exam|exams|deadline|deadlines|homework)\b", norm):
        return (
            "Juggling coursework and deadlines takes a lot of energy. Picking one small piece to "
            "outline for 10 or 15 minutes can help take the edge off without burning yourself out."
        )
    return (
        "I'm right here with you. Whenever you want to talk through what's weighing on you, or "
        "just take a quiet moment to catch your breath, this space is yours."
    )


def generate_companion_chat_reply(
    message: str,
    *,
    history: Optional[Sequence[Any]] = None,
    gemini_classifier: Optional[Callable[..., dict[str, Any]]] = None,
    gemini_chat_caller: Optional[Callable[..., Any]] = None,
    api_key: Optional[str] = None,
    model: Optional[str] = None,
) -> dict[str, Any]:
    """Run safety-first companion chat: Two-Stage Tier 3 check + Gemini reply with SAFETY block override."""
    window = extract_sliding_window(history, _SLIDING_WINDOW_SIZE)
    safety = classify_message_safety(
        message,
        history=window,
        gemini_caller=gemini_classifier,
        api_key=api_key,
        model=model,
    )

    if safety.tier == "TIER_3" or safety.urgent:
        return {
            "reply": CRISIS_SUPPORT_REPLY,
            "safety": safety,
        }

    resolved_key = GEMINI_API_KEY if api_key is None else api_key
    resolved_model = GEMINI_SAFETY_MODEL if model is None else model
    chat_caller = gemini_chat_caller or _call_gemini_companion_chat

    if resolved_key or gemini_chat_caller is not None:
        try:
            raw_reply = chat_caller(message, resolved_key, resolved_model, window)
            if isinstance(raw_reply, dict):
                reply_text = _extract_gemini_text_or_raise_if_blocked(raw_reply)
            else:
                reply_text = str(raw_reply or "").strip()
                if not reply_text:
                    raise GeminiSafetyBlockedError("EMPTY_CHAT_REPLY")
            return {
                "reply": reply_text,
                "safety": safety,
            }
        except Exception as exc:
            # Whenever Gemini throws a safety/blocked error, returns no candidates,
            # or returns SAFETY / PROHIBITED_CONTENT / BLOCKLIST / empty text -> TIER_3!
            if _is_safety_block_exception(exc) or isinstance(exc, GeminiSafetyBlockedError):
                block_reason = getattr(exc, "block_reason", "SAFETY")
                escalated = _tier3_result(
                    category="ACTIVE_SUICIDAL_OR_SELF_HARM",
                    reason=f"gemini_chat_blocked:{block_reason}",
                    stage="stage_b_gemini_blocked",
                    confidence=0.99,
                )
                return {
                    "reply": CRISIS_SUPPORT_REPLY,
                    "safety": escalated,
                }
            # Non-safety transport failure falls back to calm, non-robotic support (never generic banter)
            return {
                "reply": _fallback_calm_companion_reply(message, safety),
                "safety": safety,
            }

    return {
        "reply": _fallback_calm_companion_reply(message, safety),
        "safety": safety,
    }
