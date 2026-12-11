"""Tests for the demo-only prototype check-in scorer and Maya's 7-day timeline."""

from app.scoring import SignalObservation, compute_daily_points, score_timeline
from app.seed import MAYA_BASELINE_AND_WEEK
from tests.conftest import auth_headers


def test_maya_7_day_scoring_exact_values():
    scored = {d.day_index: d for d in score_timeline(MAYA_BASELINE_AND_WEEK)}

    # D1 (0, 0.4, 0, 0) -> points=0, sustained=0, Tier 1
    assert scored[1].daily_points == 0
    assert scored[1].sustained_score == 0
    assert scored[1].tier == 1

    # D2 (0, 0.2, 0, 1) -> points=1, sustained=0, Tier 1
    assert scored[2].daily_points == 1
    assert scored[2].sustained_score == 0
    assert scored[2].tier == 1

    # D3 (1, 0, 0, 1) -> points=2, sustained=1, Tier 1
    assert scored[3].daily_points == 2
    assert scored[3].sustained_score == 1
    assert scored[3].tier == 1

    # D4 (2, -0.5, 1, 2) -> points=6, sustained=2, Tier 1 (single difficult day not enough)
    assert scored[4].daily_points == 6
    assert scored[4].sustained_score == 2
    assert scored[4].tier == 1

    # D5 (2, -0.5, 2, 2) -> points=7, sustained=min(7,6)=6, Tier 2!
    assert scored[5].daily_points == 7
    assert scored[5].sustained_score == 6
    assert scored[5].tier == 2

    # D6 (2, -0.5, 1, 2) -> points=6, sustained=6, Tier 2 (also 3-day sleep drift >= 2)
    assert scored[6].daily_points == 6
    assert scored[6].sustained_score == 6
    assert scored[6].tier == 2

    # D7 (1, 0, 1, 1) -> points=3, sustained=3, Tier 1
    assert scored[7].daily_points == 3
    assert scored[7].sustained_score == 3
    assert scored[7].tier == 1


def test_missing_observation_sets_sustained_zero_and_gap():
    obs = [
        SignalObservation(day_index=1, day_label="Day 1", sleep_drift=2, sentiment=-0.5, withdrawal=2, deadline_pressure=2),
        SignalObservation(day_index=2, day_label="Day 2", is_missing=True),
        SignalObservation(day_index=3, day_label="Day 3", sleep_drift=2, sentiment=-0.5, withdrawal=2, deadline_pressure=2),
    ]
    scored = {d.day_index: d for d in score_timeline(obs)}
    assert scored[2].is_missing is True
    assert scored[2].daily_points is None
    assert scored[2].sustained_score == 0
    # Day 3 lacks yesterday's observation -> sustained score must be 0
    assert scored[3].daily_points == 7
    assert scored[3].sustained_score == 0
    assert scored[3].tier == 1


def test_three_consecutive_sleep_drift_triggers_tier2_even_below_5_sustained():
    obs = [
        SignalObservation(day_index=1, day_label="Day 1", sleep_drift=2, sentiment=0.2, withdrawal=0, deadline_pressure=0),
        SignalObservation(day_index=2, day_label="Day 2", sleep_drift=2, sentiment=0.2, withdrawal=0, deadline_pressure=0),
        SignalObservation(day_index=3, day_label="Day 3", sleep_drift=2, sentiment=0.2, withdrawal=0, deadline_pressure=0),
    ]
    scored = {d.day_index: d for d in score_timeline(obs)}
    assert scored[3].sustained_score == 2
    assert scored[3].tier == 2


def test_daily_points_cap_at_8():
    assert compute_daily_points(3, -1.0, 3, 3) == 8.0


def test_timeline_api_reveals_only_through_selected_day(client):
    resp = client.get(
        "/api/student/timeline?day=5",
        headers=auth_headers("demo-token-student-maya"),
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["selected_day"] == 5
    assert [d["day_index"] for d in data["visible_days"]] == [1, 2, 3, 4, 5]
    assert data["upcoming_days"] == ["Day 6", "Day 7"]
    assert data["current_day"]["sustained_score"] == 6
    assert data["current_day"]["tier"] == 2
