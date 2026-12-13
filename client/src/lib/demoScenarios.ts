import type { DailySignal, DemoScenarioId, MoodLevel, TimelineResponse } from '../types';

export interface DemoScenarioConfig {
  id: DemoScenarioId;
  number: number;
  title: string;
  shortLabel: string;
  tier: 1 | 2 | 3;
  tierLabel: string;
  summary: string;
  defaultMood: MoodLevel;
  dayNumber: number;
  timelineDays: DailySignal[];
  ruleExplanation: string;
  examRoutineManaged?: boolean;
  requiresWelfareAlert?: boolean;
  opensUrgentHelp?: boolean;
}

function makeDay(
  day_index: number,
  sleep_drift: number,
  sentiment: number,
  withdrawal: number,
  deadline_pressure: number,
  sustained_score: number,
  tier: number,
  reason: string
): DailySignal {
  const daily_points = Math.min(
    8,
    Math.max(0, Math.round((sleep_drift + withdrawal + deadline_pressure + 2 * Math.max(0, -sentiment)) * 100) / 100)
  );
  return {
    day_index,
    day_label: `Day ${day_index}`,
    sleep_drift,
    sentiment,
    withdrawal,
    deadline_pressure,
    is_missing: false,
    daily_points,
    sustained_score,
    tier,
    reason,
  };
}

export const DEMO_SCENARIOS: DemoScenarioConfig[] = [
  {
    id: 'normal_student',
    number: 1,
    title: 'Normal student',
    shortLabel: '1. Normal student',
    tier: 1,
    tierLabel: 'Tier 1 · Normal Support',
    summary: 'Steady sleep, balanced mood, and regular campus routine. Self-guided mode only.',
    defaultMood: 'Good',
    dayNumber: 5,
    ruleExplanation: 'Sustained score stays low (1.5 / 8). No check-in escalation or external alerts.',
    timelineDays: [
      makeDay(1, 0, 0.4, 0, 0, 0, 1, 'Steady baseline (Tier 1).'),
      makeDay(2, 0, 0.3, 0, 1, 0, 1, 'Mild coursework activity (Tier 1).'),
      makeDay(3, 0, 0.3, 0, 1, 1, 1, 'Balanced mood and rest (Tier 1).'),
      makeDay(4, 1, 0.1, 0, 1, 1.5, 1, 'Normal study week load (Tier 1).'),
      makeDay(5, 0, 0.2, 0, 1, 1.5, 1, 'Steady sleep and routine maintained (Tier 1).'),
    ],
  },
  {
    id: 'temp_low_mood',
    number: 2,
    title: 'Temporary low mood',
    shortLabel: '2. Temporary low mood',
    tier: 1,
    tierLabel: 'Tier 1 · Normal Support',
    summary: 'Student has been feeling low for 1–3 days. Gentle self-care tools shown; no external alerts.',
    defaultMood: 'Low',
    dayNumber: 5,
    ruleExplanation:
      'Low mood for 1–3 days stays in Tier 1 self-guided support. No external alerts are triggered.',
    timelineDays: [
      makeDay(1, 0, 0.3, 0, 0, 0, 1, 'Steady start of week (Tier 1).'),
      makeDay(2, 0, 0.1, 0, 1, 0.5, 1, 'Normal week rhythm (Tier 1).'),
      makeDay(3, 1, -0.2, 0, 1, 1.0, 1, 'Brief dip in mood (Tier 1).'),
      makeDay(4, 1, -0.4, 1, 1, 2.4, 1, 'Feeling low for 2 days, below sustained threshold (Tier 1).'),
      makeDay(5, 1, -0.3, 1, 1, 3.6, 1, 'Temporary low mood (1–3 days): AI companion & relaxation tools offered, zero external alerts.'),
    ],
  },
  {
    id: 'tier2_recommended',
    number: 3,
    title: 'Tier 2 counselling recommendation',
    shortLabel: '3. Tier 2 recommended',
    tier: 2,
    tierLabel: 'Tier 2 · Counselling Recommended',
    summary: 'Sustained negative pattern across multiple days. Student is invited to review and approve a Care Card.',
    defaultMood: 'Low',
    dayNumber: 5,
    ruleExplanation:
      'Sustained score reached 6 (>= 5) across Day 4 and Day 5. Optional Care Card invitation shown to student.',
    timelineDays: [
      makeDay(1, 0, 0.4, 0, 0, 0, 1, 'Baseline steady (Tier 1).'),
      makeDay(2, 0, 0.2, 0, 1, 0, 1, 'Mild deadline increase (Tier 1).'),
      makeDay(3, 1, 0.0, 0, 1, 1, 1, 'Noticeable fatigue starting (Tier 1).'),
      makeDay(4, 2, -0.5, 1, 2, 2, 1, 'Single high day (6 pts), waiting to confirm sustained pattern (Tier 1).'),
      makeDay(5, 2, -0.5, 2, 2, 6, 2, 'Sustained score = 6 (>= 5) across two days: Tier 2 optional counselling check-in offered.'),
    ],
  },
  {
    id: 'tier2_declined',
    number: 4,
    title: 'Tier 2 declined',
    shortLabel: '4. Tier 2 declined',
    tier: 2,
    tierLabel: 'Tier 2 · Declined ("Not now")',
    summary: 'Student chose "Not now" on the Tier 2 check-in. Supportive message shown; stays on normal dashboard.',
    defaultMood: 'Okay',
    dayNumber: 5,
    ruleExplanation:
      'Student declined counselling check-in ("Not now"). Consent respected: no Care Card created, no external alerts sent.',
    timelineDays: [
      makeDay(1, 0, 0.4, 0, 0, 0, 1, 'Baseline steady (Tier 1).'),
      makeDay(2, 0, 0.2, 0, 1, 0, 1, 'Mild deadline increase (Tier 1).'),
      makeDay(3, 1, 0.0, 0, 1, 1, 1, 'Noticeable fatigue starting (Tier 1).'),
      makeDay(4, 2, -0.5, 1, 2, 2, 1, 'Heavy day (Tier 1).'),
      makeDay(5, 2, -0.5, 2, 2, 6, 2, 'Tier 2 check-in offered and respectfully paused by student ("Not now").'),
    ],
  },
  {
    id: 'tier3_concern',
    number: 5,
    title: 'Sustained Tier 3 concern',
    shortLabel: '5. Sustained Tier 3',
    tier: 3,
    tierLabel: 'Tier 3 · Sustained High Concern',
    summary: 'Persistent multi-day high-concern pattern triggers a minimal confidential Welfare Admin alert (Pending Review) with zero chat text.',
    defaultMood: 'Very Low',
    dayNumber: 7,
    requiresWelfareAlert: true,
    ruleExplanation:
      'Persistent severe strain (daily points 7–8 for 4+ consecutive days with sleep disruption & withdrawal). Confidential Welfare Admin alert queued as Pending Review without exposing private chats.',
    timelineDays: [
      makeDay(1, 1, -0.2, 1, 1, 1, 1, 'Early strain noticed (Tier 1).'),
      makeDay(2, 2, -0.4, 1, 1, 3.4, 1, 'Escalating sleep drift (Tier 1).'),
      makeDay(3, 2, -0.6, 2, 2, 4.8, 2, '3-day pattern emerging (Tier 2).'),
      makeDay(4, 3, -0.7, 2, 2, 7.2, 2, 'High sustained strain (Tier 2).'),
      makeDay(5, 3, -0.8, 2, 2, 8.0, 3, 'Persistent high concern (Tier 3 welfare review).'),
      makeDay(6, 3, -0.8, 3, 2, 8.0, 3, 'Continued severe withdrawal & sleep loss (Tier 3).'),
      makeDay(7, 3, -0.9, 3, 2, 8.0, 3, 'Sustained Tier 3 high concern: minimal confidential Welfare Admin alert active (Pending Review).'),
    ],
  },
  {
    id: 'exam_stress',
    number: 6,
    title: 'Exam stress without escalation',
    shortLabel: '6. Exam stress (7d)',
    tier: 1,
    tierLabel: 'Tier 1 · Exam Stress (Routine Managed)',
    summary: '7 days of exam stress while maintaining meals, sleep window, and study breaks. Does NOT trigger Tier 3.',
    defaultMood: 'Okay',
    dayNumber: 7,
    examRoutineManaged: true,
    ruleExplanation:
      'Seven consecutive days of exam deadline pressure (deadline=3), but sleep, meals, and social connection remain steady. Stays in Tier 1 without triggering Tier 3.',
    timelineDays: [
      makeDay(1, 0, 0.1, 0, 2, 1.5, 1, 'Exam week prep started; routine steady (Tier 1).'),
      makeDay(2, 1, 0.0, 0, 2, 2.0, 1, 'Busy revision; sleeping 7h (Tier 1).'),
      makeDay(3, 1, -0.1, 0, 3, 3.0, 1, 'Midterm pressure high; taking study breaks (Tier 1).'),
      makeDay(4, 1, -0.1, 0, 3, 4.2, 1, 'Consistent exam stress; routine maintained (Tier 1).'),
      makeDay(5, 1, -0.1, 0, 3, 4.2, 1, 'Still managing meals & sleep despite exams (Tier 1).'),
      makeDay(6, 1, 0.0, 0, 3, 4.0, 1, 'Day 6 exam stress; zero withdrawal or crisis signals (Tier 1).'),
      makeDay(7, 0, 0.1, 0, 3, 3.0, 1, '7 days of exam stress managed cleanly — does NOT auto-trigger Tier 3.'),
    ],
  },
  {
    id: 'urgent_help',
    number: 7,
    title: 'Urgent help scenario',
    shortLabel: '7. Urgent help',
    tier: 3,
    tierLabel: 'Urgent Help · Immediate Human Support',
    summary: 'Immediate human support screen, completely separate from duration-based tier scoring.',
    defaultMood: 'Very Low',
    dayNumber: 5,
    opensUrgentHelp: true,
    ruleExplanation:
      'Immediate safety support is always available on demand and operates independently of duration-based tiers.',
    timelineDays: [
      makeDay(1, 0, 0.2, 0, 1, 0, 1, 'Baseline.'),
      makeDay(2, 0, 0.1, 0, 1, 1, 1, 'Normal day.'),
      makeDay(3, 1, -0.2, 0, 1, 1.4, 1, 'Mild stress.'),
      makeDay(4, 1, -0.3, 1, 1, 2.4, 1, 'Tired.'),
      makeDay(5, 1, -0.4, 1, 1, 2.6, 1, 'Student requested immediate human support directly.'),
    ],
  },
];

export function getDemoScenario(id: DemoScenarioId): DemoScenarioConfig {
  return DEMO_SCENARIOS.find((s) => s.id === id) ?? DEMO_SCENARIOS[2];
}

export function buildScenarioTimeline(
  scenario: DemoScenarioConfig,
  studentId: string,
  studentName: string
): TimelineResponse {
  const days = scenario.timelineDays;
  const current = days[days.length - 1];
  return {
    student_id: studentId,
    student_name: studentName,
    selected_day: scenario.dayNumber,
    current_day: current,
    visible_days: days,
    upcoming_days:
      scenario.dayNumber < 7
        ? Array.from({ length: 7 - scenario.dayNumber }, (_, i) => `Day ${scenario.dayNumber + i + 1}`)
        : [],
    prototype_rule_note: scenario.ruleExplanation,
  };
}
