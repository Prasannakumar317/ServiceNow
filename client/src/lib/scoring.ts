import type { DailySignal } from '../types';

/**
 * Exact client-side parity with server/app/scoring.py.
 * Daily points = min(8, sleep + withdrawal + deadline + 2 * max(0, -sentiment))
 */
export function computeDailyPoints(
  sleepDrift: number,
  sentiment: number,
  withdrawal: number,
  deadlinePressure: number
): number {
  const raw =
    sleepDrift + withdrawal + deadlinePressure + 2 * Math.max(0, -sentiment);
  return Math.round(Math.min(8, Math.max(0, raw)) * 100) / 100;
}

export function scoreLocalDay(
  today: {
    day_index: number;
    day_label: string;
    sleep_drift: number;
    sentiment: number;
    withdrawal: number;
    deadline_pressure: number;
  },
  yesterday: DailySignal | undefined,
  twoDaysAgo: DailySignal | undefined
): DailySignal {
  const dailyPoints = computeDailyPoints(
    today.sleep_drift,
    today.sentiment,
    today.withdrawal,
    today.deadline_pressure
  );

  const sustainedScore =
    yesterday && !yesterday.is_missing && yesterday.daily_points !== null
      ? Math.round(Math.min(dailyPoints, yesterday.daily_points) * 100) / 100
      : 0;

  const threeDaySleep =
    today.sleep_drift >= 2 &&
    yesterday !== undefined &&
    !yesterday.is_missing &&
    (yesterday.sleep_drift ?? 0) >= 2 &&
    twoDaysAgo !== undefined &&
    !twoDaysAgo.is_missing &&
    (twoDaysAgo.sleep_drift ?? 0) >= 2;

  const tier = sustainedScore >= 5 || threeDaySleep ? 2 : 1;
  let reason = `Sustained score is ${sustainedScore} (< 5) and sleep drift streak is below 3 days (Tier 1).`;
  if (tier === 2 && sustainedScore >= 5) {
    reason = `Prototype check-in rule triggered Tier 2: sustained score is ${sustainedScore} (>= 5) across today and yesterday.`;
  } else if (tier === 2 && threeDaySleep) {
    reason =
      'Prototype check-in rule triggered Tier 2: sleep drift has been at least 2 for three consecutive calendar days.';
  }

  return {
    day_index: today.day_index,
    day_label: today.day_label,
    sleep_drift: today.sleep_drift,
    sentiment: today.sentiment,
    withdrawal: today.withdrawal,
    deadline_pressure: today.deadline_pressure,
    is_missing: false,
    daily_points: dailyPoints,
    sustained_score: sustainedScore,
    tier,
    reason,
  };
}
