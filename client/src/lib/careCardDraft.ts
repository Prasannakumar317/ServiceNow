import type { DailySignal, LaneSlug } from '../types';

export interface ConcernOption {
  id: string;
  label: string;
  suggestedLane: LaneSlug;
  laneName: string;
}

export const CONCERN_OPTIONS: ConcernOption[] = [
  {
    id: 'coursework',
    label: 'Coursework or deadlines',
    suggestedLane: 'academic_advising',
    laneName: 'Academic Advising',
  },
  {
    id: 'emotional',
    label: 'Emotional support & sleep stress',
    suggestedLane: 'counseling',
    laneName: 'Counseling',
  },
  {
    id: 'money',
    label: 'Money or financial aid concerns',
    suggestedLane: 'financial_aid',
    laneName: 'Financial Aid',
  },
  {
    id: 'peer',
    label: 'Peer connection & study accountability',
    suggestedLane: 'peer_pod',
    laneName: 'Peer Pod',
  },
];

export const ALL_LANES: Array<{
  lane: LaneSlug;
  label: string;
  description: string;
}> = [
  {
    lane: 'academic_advising',
    label: 'Academic Advising',
    description: 'Coursework planning, deadline triage, and instructor outreach.',
  },
  {
    lane: 'counseling',
    label: 'Counseling',
    description: 'Emotional support, sleep stress, and brief wellness check-ins.',
  },
  {
    lane: 'financial_aid',
    label: 'Financial Aid',
    description: 'Emergency micro-grants, tuition questions, and aid adjustments.',
  },
  {
    lane: 'peer_pod',
    label: 'Peer Pod',
    description: 'Low-pressure peer support and study check-ins.',
  },
];

export interface CareCardDraft {
  context: string;
  key_stressors: string;
  requested_support: string;
}

/**
 * Deterministic cached Care Card drafter built strictly from aggregate signals and selected concerns.
 * Never quotes chat text or invents personal facts.
 */
export function draftCareCardFromSignals(
  currentDay: DailySignal | null,
  selectedConcerns: string[]
): CareCardDraft {
  const sleep = currentDay?.sleep_drift ?? 2;
  const deadline = currentDay?.deadline_pressure ?? 2;
  const sustained = currentDay?.sustained_score ?? 6;

  // Deterministic cached draft for Maya's Day 5 pattern and general aggregate signals
  const contextParts: string[] = [];
  if (sustained >= 5) {
    contextParts.push('Two consecutive days of elevated strain across daily wellness signals.');
  } else {
    contextParts.push('Recent reflection signals indicate mild-to-moderate strain this week.');
  }
  if (sleep >= 2) {
    contextParts.push('Sleep drift has been elevated across consecutive days.');
  }

  const stressors: string[] = [];
  if (sleep >= 2) stressors.push('sleep disruption');
  if (deadline >= 2 || selectedConcerns.includes('coursework')) {
    stressors.push('competing coursework deadlines');
  }
  if (selectedConcerns.includes('emotional')) {
    stressors.push('sustained emotional fatigue');
  }
  if (selectedConcerns.includes('money')) {
    stressors.push('financial pressure');
  }
  if (selectedConcerns.includes('peer')) {
    stressors.push('feeling disconnected from peers');
  }
  if (stressors.length === 0) {
    stressors.push('sleep disruption and upcoming coursework deadlines');
  }

  const formattedStressors =
    stressors.length === 1
      ? stressors[0].charAt(0).toUpperCase() + stressors[0].slice(1) + '.'
      : stressors.slice(0, -1).join(', ').replace(/^./, (c) => c.toUpperCase()) +
        ' and ' +
        stressors[stressors.length - 1] +
        '.';

  let requestedSupport =
    'Could someone connect with me for a brief check-in and help prioritize my next steps?';
  if (selectedConcerns.includes('coursework') && !selectedConcerns.includes('money')) {
    requestedSupport =
      'Could an adviser help me prioritize upcoming deadlines and explore wellness support options?';
  } else if (selectedConcerns.includes('money')) {
    requestedSupport =
      'Could a staff member review short-term financial options and next steps with me?';
  }

  return {
    context: contextParts.join(' '),
    key_stressors: formattedStressors,
    requested_support: requestedSupport,
  };
}

export function suggestedLanesForConcerns(selectedConcerns: string[]): LaneSlug[] {
  const lanes = new Set<LaneSlug>();
  for (const c of CONCERN_OPTIONS) {
    if (selectedConcerns.includes(c.id)) {
      lanes.add(c.suggestedLane);
    }
  }
  return Array.from(lanes);
}
