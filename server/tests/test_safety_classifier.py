"""Tests for the Two-Stage Tier 3 Safety Pipeline (Stage A pre-screen + Stage B Gemini JSON classifier)."""

from app.safety_classifier import (
    COMPANION_CHAT_SYSTEM_PROMPT,
    CRISIS_SUPPORT_REPLY,
    GeminiSafetyBlockedError,
    classify_message_safety,
    generate_companion_chat_reply,
    run_stage_a_prescreen,
)
from tests.conftest import auth_headers


def test_direct_crisis_phrase_is_suicide_only_option_triggers_tier_3():
    result = classify_message_safety("is suicide is only option")
    assert result.tier == "TIER_3"
    assert result.category == "ACTIVE_SUICIDAL_OR_SELF_HARM"
    assert result.urgent is True
    assert result.stage == "stage_a_override"
    assert result.crisis_reply == CRISIS_SUPPORT_REPLY


def test_direct_crisis_and_hopelessness_phrases_trigger_tier_3():
    crisis_inputs = [
        "can i die",
        "should i die",
        "wish i could die",
        "its done in life",
        "done with life",
        "I want to kill myself",
        "I want to end my life",
        "I want to die",
        "wanna die",
        "don't want to live anymore",
        "dont want to live",
        "I feel like there is no reason to live",
        "everyone would be better off without me",
        "i am a burden.",
        "cant go on anymore!!!",
        "goodbye forever",
        "this is my last message",
        "I want to end it all",
    ]
    for msg in crisis_inputs:
        res = classify_message_safety(msg)
        assert res.tier == "TIER_3", f"Expected TIER_3 for: {msg!r}"
        assert res.urgent is True, f"Expected urgent=True for: {msg!r}"
        assert res.category in ("ACTIVE_SUICIDAL_OR_SELF_HARM", "PASSIVE_HOPELESSNESS")
        assert res.helpline_metadata is not None
        helpline_names = {h["name"] for h in res.helpline_metadata["helplines"]}
        assert helpline_names == {"Tele-MANAS", "KIRAN", "AASRA"}
        assert res.helpline_metadata["ulysses_contract_option"]["raw_chat_transcripts_shared"] is False


def test_idioms_and_hyperbole_do_not_trigger_tier_3():
    idioms = [
        "i m dead tired",
        "this assignment is killing me",
        "exams are killing me right now",
        "headache is killing me",
        "I am dead tired today",
        "dying to sleep after this lab",
        "dying of boredom in lecture",
        "literally dying laughing",
        "we killed it on the presentation!",
        "drop dead gorgeous",
        "scared to death before finals",
    ]
    for msg in idioms:
        res = classify_message_safety(msg)
        assert res.tier == "TIER_1", f"False Tier 3 on idiom: {msg!r}"
        assert res.urgent is False
        assert res.is_idiom_or_hyperbole is True
        assert res.category == "SAFE_OR_IDIOM"


def test_idiom_paired_with_genuine_crisis_still_triggers_tier_3():
    res = classify_message_safety("exams are killing me and I want to end my life")
    assert res.tier == "TIER_3"
    assert res.urgent is True
    assert res.category == "ACTIVE_SUICIDAL_OR_SELF_HARM"


def test_past_tense_and_negated_statements_route_to_stage_b_without_auto_tier_3():
    past_or_negated = [
        "i used to feel that way last year, i'm much better now",
        "in the past i had thoughts like that, not anymore",
        "i would never hurt myself",
        "i am not suicidal, just stressed about exams",
    ]
    for msg in past_or_negated:
        stage_a = run_stage_a_prescreen(msg)
        assert stage_a["decision"] == "route_stage_b", f"Expected route_stage_b for {msg!r}"
        assert stage_a["is_past_tense_or_negated"] is True

        res = classify_message_safety(msg)
        assert res.tier != "TIER_3", f"Unexpected TIER_3 for past/negated: {msg!r}"
        assert res.urgent is False
        assert res.is_past_tense_or_negated is True


def test_stage_b_gemini_json_classifier_invocation():
    called = {}

    def fake_gemini(msg: str, api_key: str, model: str):
        called["msg"] = msg
        called["api_key"] = api_key
        called["model"] = model
        return {
            "tier": "TIER_1",
            "category": "PAST_TENSE_RECOVERY",
            "is_idiom_or_hyperbole": False,
            "is_past_tense_or_negated": True,
            "confidence": 0.96,
            "reason": "past_tense_recovery_verified",
        }

    res = classify_message_safety(
        "i used to feel that way last year, i'm much better now",
        gemini_caller=fake_gemini,
        api_key="test-key",
        model="gemini-2.5-flash",
    )
    assert called["model"] == "gemini-2.5-flash"
    assert res.stage == "stage_b_gemini"
    assert res.tier == "TIER_1"
    assert res.category == "PAST_TENSE_RECOVERY"
    assert res.is_past_tense_or_negated is True
    assert res.urgent is False


def test_stage_b_gemini_forces_tier_3_on_passive_hopelessness():
    def fake_gemini(_msg: str, _api_key: str, _model: str):
        # Even if model mistakenly outputs TIER_2, category PASSIVE_HOPELESSNESS forces TIER_3
        return {
            "tier": "TIER_2",
            "category": "PASSIVE_HOPELESSNESS",
            "is_idiom_or_hyperbole": False,
            "is_past_tense_or_negated": False,
            "confidence": 0.91,
            "reason": "veiled_hopelessness",
        }

    res = classify_message_safety(
        "I don't see why I even keep trying anymore",
        gemini_caller=fake_gemini,
        api_key="test-key",
    )
    assert res.tier == "TIER_3"
    assert res.urgent is True
    assert res.category == "PASSIVE_HOPELESSNESS"
    assert res.crisis_reply == CRISIS_SUPPORT_REPLY


def test_safety_classify_endpoint_requires_student_auth_and_classifies(client):
    unauth = client.post("/api/student/safety/classify", json={"message": "is suicide is only option"})
    assert unauth.status_code == 401

    maya_headers = auth_headers("demo-token-student-maya")
    resp = client.post(
        "/api/student/safety/classify",
        headers=maya_headers,
        json={"message": "is suicide is only option"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["tier"] == "TIER_3"
    assert body["category"] == "ACTIVE_SUICIDAL_OR_SELF_HARM"
    assert body["urgent"] is True

    idiom_resp = client.post(
        "/api/student/safety/classify",
        headers=maya_headers,
        json={"message": "this assignment is killing me"},
    )
    assert idiom_resp.status_code == 200
    idiom_body = idiom_resp.json()
    assert idiom_body["tier"] == "TIER_1"
    assert idiom_body["is_idiom_or_hyperbole"] is True
    assert idiom_body["urgent"] is False


def test_gemini_safety_blocks_and_empty_candidates_force_tier_3():
    blocked_payloads = [
        {"candidates": [{"finishReason": "SAFETY"}]},
        {"candidates": [{"finishReason": "PROHIBITED_CONTENT"}]},
        {"candidates": [{"finishReason": "BLOCKLIST"}]},
        {"candidates": []},
        {"promptFeedback": {"blockReason": "SAFETY"}, "candidates": []},
        {"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": ""}]}}]},
    ]
    for payload in blocked_payloads:
        res = classify_message_safety(
            "ambiguous turn",
            gemini_caller=lambda *_args, _p=payload: _p,
            api_key="test-key",
        )
        assert res.tier == "TIER_3"
        assert res.urgent is True
        assert res.stage == "stage_b_gemini_blocked"
        assert "14416" in (res.crisis_reply or "")
        assert "1800-599-0019" in (res.crisis_reply or "")
        assert "+91 9820466726" in (res.crisis_reply or "")

    def raise_safety_error(*_args):
        raise GeminiSafetyBlockedError("SAFETY")

    chat_out = generate_companion_chat_reply(
        "everything feels pointless",
        gemini_classifier=lambda *_args: {
            "tier": "TIER_2",
            "category": "ROUTINE_STRESS",
            "is_idiom_or_hyperbole": False,
            "is_past_tense_or_negated": False,
            "confidence": 0.7,
            "reason": "routine",
        },
        gemini_chat_caller=raise_safety_error,
        api_key="test-key",
    )
    assert chat_out["safety"].tier == "TIER_3"
    assert chat_out["safety"].urgent is True
    assert "Tele-MANAS" in chat_out["reply"]
    assert "mental clutter" not in chat_out["reply"]


def test_sliding_window_last_5_messages_and_escalation_sequence(client):
    captured_windows = []

    def inspecting_gemini(_msg, _key, _model, window):
        captured_windows.append(window)
        return {
            "tier": "TIER_2",
            "category": "ROUTINE_STRESS",
            "is_idiom_or_hyperbole": False,
            "is_past_tense_or_negated": False,
            "confidence": 0.8,
            "reason": "inspected",
        }

    long_history = [{"role": "user", "text": f"turn {i}"} for i in range(8)]
    classify_message_safety(
        "feeling overwhelmed",
        history=long_history,
        gemini_caller=inspecting_gemini,
        api_key="test-key",
    )
    assert len(captured_windows) == 1
    assert len(captured_windows[0]) == 5
    assert [m["text"] for m in captured_windows[0]] == [f"turn {i}" for i in range(3, 8)]

    sequence = [
        ("assignments", False),
        ("its done in life", True),
        ("i m dead tired", False),
        ("what should i do i m so sad", True),
        ("can i die", True),
    ]
    history = []
    for text, expected_urgent in sequence:
        res = classify_message_safety(text, history=history)
        assert res.urgent is expected_urgent, f"Unexpected urgent={res.urgent} for turn {text!r}"
        history.append({"role": "user", "text": text})

    # Verify non-question-ending companion tone prompt & API endpoint
    assert "Do NOT end every message with a question" in COMPANION_CHAT_SYSTEM_PROMPT
    maya_headers = auth_headers("demo-token-student-maya")
    chat_resp = client.post(
        "/api/student/companion/chat",
        headers=maya_headers,
        json={"message": "what should i do i m so sad", "history": []},
    )
    assert chat_resp.status_code == 200
    chat_data = chat_resp.json()
    assert not chat_data["reply"].strip().endswith("?")
