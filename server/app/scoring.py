"""Demo-only prototype check-in scoring rule and Tier calculation."""

from dataclasses import dataclass
from typing import Optional, Sequence


@dataclass(frozen=True)
class SignalObservation:
    """Single day's signal observation (or missing observation if is_missing=True)."""

    day_index: int  # 1..7 for demo days, <=0 for prior synthetic baseline
    day_label: str
    sleep_drift: Optional[float] = None
    sentiment: Optional[float] = None
    withdrawal: Optional[float] = None
    deadline_pressure: Optional[float] = None
    is_missing: bool = False


@dataclass(frozen=True)
class ScoredDay:
    """Scored daily signal result."""

    day_index: int
    day_label: str
    sleep_drift: Optional[float]
    sentiment: Optional[float]
    withdrawal: Optional[float]
    deadline_pressure: Optional[float]
    is_missing: bool
    daily_points: Optional[float]
    sustained_score: float
    tier: int
    reason: str


def compute_daily_points(
    sleep_drift: float,
    sentiment: float,
    withdrawal: float,
    deadline_pressure: float,
) -> float:
    """Compute daily points = min(8, sleep + withdrawal + deadline + 2 * max(0, -sentiment))."""
    raw = sleep_drift + withdrawal + deadline_pressure + 2.0 * max(0.0, -sentiment)
    return round(min(8.0, max(0.0, raw)), 2)


def score_timeline(observations: Sequence[SignalObservation]) -> list[ScoredDay]:
    """Score an ordered sequence of daily signal observations.

    Rules:
    - Daily points = min(8, sleep + withdrawal + deadline + 2 * max(0, -sentiment)).
    - Sustained score is the lower of today's and yesterday's points, or 0 without both observations.
    - Offer Tier 2 when sustained_score >= 5 OR when sleep_drift >= 2 for 3 consecutive calendar days.
    - Otherwise Tier 1.
    """
    sorted_obs = sorted(observations, key=lambda o: o.day_index)
    by_day = {o.day_index: o for o in sorted_obs}

    daily_points_by_day: dict[int, Optional[float]] = {}
    for obs in sorted_obs:
        if (
            obs.is_missing
            or obs.sleep_drift is None
            or obs.sentiment is None
            or obs.withdrawal is None
            or obs.deadline_pressure is None
        ):
            daily_points_by_day[obs.day_index] = None
        else:
            daily_points_by_day[obs.day_index] = compute_daily_points(
                obs.sleep_drift,
                obs.sentiment,
                obs.withdrawal,
                obs.deadline_pressure,
            )

    results: list[ScoredDay] = []
    for obs in sorted_obs:
        today_pts = daily_points_by_day.get(obs.day_index)
        prev_obs = by_day.get(obs.day_index - 1)
        prev_pts = daily_points_by_day.get(obs.day_index - 1) if prev_obs else None

        if today_pts is not None and prev_pts is not None:
            sustained = round(min(today_pts, prev_pts), 2)
        else:
            sustained = 0.0

        # Check 3 consecutive calendar days (day_index, day_index-1, day_index-2) with sleep_drift >= 2
        three_day_sleep = True
        for offset in (0, 1, 2):
            d = by_day.get(obs.day_index - offset)
            if d is None or d.is_missing or d.sleep_drift is None or d.sleep_drift < 2:
                three_day_sleep = False
                break

        if obs.is_missing or today_pts is None:
            tier = 1
            reason = "No observation recorded for this day."
        elif sustained >= 5.0 and three_day_sleep:
            tier = 2
            reason = (
                f"Prototype check-in rule triggered Tier 2: sustained score is {sustained:g} (>= 5) "
                "and sleep drift has been >= 2 for three consecutive days."
            )
        elif sustained >= 5.0:
            tier = 2
            reason = (
                f"Prototype check-in rule triggered Tier 2: sustained score is {sustained:g} (>= 5) "
                "across today and yesterday."
            )
        elif three_day_sleep:
            tier = 2
            reason = (
                "Prototype check-in rule triggered Tier 2: sleep drift has been at least 2 "
                "for three consecutive calendar days."
            )
        else:
            tier = 1
            if today_pts >= 5.0 and sustained < 5.0:
                reason = (
                    f"Single-day points reached {today_pts:g}, but sustained score is {sustained:g} (< 5); "
                    "one difficult day stays at Tier 1."
                )
            else:
                reason = f"Sustained score is {sustained:g} (< 5) and sleep drift streak is below 3 days (Tier 1)."

        results.append(
            ScoredDay(
                day_index=obs.day_index,
                day_label=obs.day_label,
                sleep_drift=obs.sleep_drift,
                sentiment=obs.sentiment,
                withdrawal=obs.withdrawal,
                deadline_pressure=obs.deadline_pressure,
                is_missing=obs.is_missing,
                daily_points=today_pts,
                sustained_score=sustained,
                tier=tier,
                reason=reason,
            )
        )

    return results
