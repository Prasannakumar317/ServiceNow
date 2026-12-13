import type {
  CrisisPlan,
  DemoPersona,
  LaneSlug,
  PreviewProjection,
  SessionInfo,
  StaffCaseDetail,
  StaffCaseSummary,
  StaffSlot,
  StudentPrototypeData,
  TimelineResponse,
  TrustReceipt,
  UrgentHelpOverview,
} from '../types';

const STORAGE_KEY = 'pulsebridge_prototype_state_v1';
const MOCK_BACKEND_KEY = 'pulsebridge_mock_backend_v1';

export const DEFAULT_PROTOTYPE_DATA: StudentPrototypeData = {
  onboardingCompleted: false,
  noSupportCircleSelected: false,
  supportCircle: [
    {
      id: 'sc-1',
      name: 'Riya Sharma',
      contactInfo: 'riya.sharma@campus.edu',
      relationship: 'Close Friend',
      createdAt: new Date(Date.now() - 4 * 86400 * 1000).toISOString(),
    },
  ],
  todayMood: 'Okay',
  moodHistory: [
    {
      id: 'mood-d1',
      dateLabel: 'Dec 08',
      isoDate: '2026-12-08',
      mood: 'Good',
      energy: 4,
      sleepHours: 7.5,
      stressLevel: 'Low',
      concentration: 'Focused',
      routine: ['Ate regular meals', 'Kept sleep schedule'],
      tags: ['Steady start'],
      note: 'Good start to the week and caught up on reading.',
    },
    {
      id: 'mood-d2',
      dateLabel: 'Dec 09',
      isoDate: '2026-12-09',
      mood: 'Good',
      energy: 4,
      sleepHours: 7.0,
      stressLevel: 'Moderate',
      concentration: 'Steady',
      routine: ['Moved / walked', 'Ate regular meals'],
      tags: ['Coursework'],
      note: 'Two lab deadlines posted, manageable so far.',
    },
    {
      id: 'mood-d3',
      dateLabel: 'Dec 10',
      isoDate: '2026-12-10',
      mood: 'Okay',
      energy: 3,
      sleepHours: 6.0,
      stressLevel: 'Moderate',
      concentration: 'Fair',
      routine: ['Ate regular meals'],
      tags: ['Sleep', 'Deadlines'],
      note: 'Stayed up past 1 AM finishing problem set.',
    },
    {
      id: 'mood-d4',
      dateLabel: 'Dec 11',
      isoDate: '2026-12-11',
      mood: 'Low',
      energy: 2,
      sleepHours: 5.0,
      stressLevel: 'High',
      concentration: 'Scattered',
      routine: ['Took screen break'],
      tags: ['Deadlines', 'Sleep'],
      note: 'Keep switching between assignments and losing focus.',
    },
    {
      id: 'mood-d5',
      dateLabel: 'Dec 12 (Today)',
      isoDate: '2026-12-12',
      mood: 'Okay',
      energy: 3,
      sleepHours: 5.5,
      stressLevel: 'High',
      concentration: 'Fair',
      routine: ['Moved / walked', 'Talked with someone'],
      tags: ['Deadlines', 'Sleep', 'Fatigue'],
      note: 'Feeling worn out with two exams coming up, taking it step by step.',
    },
  ],
  goals: [
    {
      id: 'goal-1',
      title: 'Outline the nearest assignment for 15 minutes',
      category: 'Study',
      completed: true,
    },
    {
      id: 'goal-2',
      title: 'Dim screens 30 minutes before sleep tonight',
      category: 'Sleep',
      completed: false,
    },
    {
      id: 'goal-3',
      title: 'Complete one 2-minute breathing reset',
      category: 'Wellbeing',
      completed: true,
    },
    {
      id: 'goal-4',
      title: 'Send a brief check-in text to someone in my circle',
      category: 'Connection',
      completed: false,
    },
  ],
  calmMinutesCompleted: 14,
  toolkitSessionsCount: 4,
  savedResourceIds: ['res-1', 'res-3'],
  appointments: [
    {
      id: 'appt-demo-1',
      lane: 'academic_advising',
      laneLabel: 'Academic Advising',
      staffName: 'Jordan Alvarez',
      slotLabel: 'Tomorrow, 10:30 AM - 11:00 AM (Advising Room 204 / Video)',
      status: 'Confirmed',
      notes: '15-minute deadline triage & extension planning',
    },
  ],
  settings: {
    defaultExpiryDays: 7,
    enableLocalLlm: false,
    discreetMode: false,
    dailyReminderEnabled: true,
  },
  routingRules: [
    {
      lane: 'academic_advising',
      departmentName: 'Academic Advising',
      leadStaff: 'Jordan Alvarez',
      slaTarget: '< 24 hours',
      active: true,
    },
    {
      lane: 'counseling',
      departmentName: 'Campus Counseling & Wellness',
      leadStaff: 'Dr. Priya Nair',
      slaTarget: '< 48 hours',
      active: true,
    },
    {
      lane: 'financial_aid',
      departmentName: 'Student Financial Aid',
      leadStaff: 'Elena Brooks',
      slaTarget: '< 48 hours',
      active: true,
    },
    {
      lane: 'peer_pod',
      departmentName: 'Peer Support Pods',
      leadStaff: 'Samira Chen',
      slaTarget: '< 24 hours',
      active: true,
    },
  ],
};

const VALID_MOODS = new Set(['Very Low', 'Low', 'Okay', 'Good', 'Very Good']);
const LEGACY_MOOD_MAP: Record<string, StudentPrototypeData['todayMood']> = {
  Calm: 'Very Good',
  Steady: 'Good',
  Tired: 'Okay',
  Stressed: 'Low',
  Overwhelmed: 'Very Low',
};

function normalizeMood(raw: unknown): StudentPrototypeData['todayMood'] {
  if (typeof raw === 'string') {
    if (VALID_MOODS.has(raw)) return raw as StudentPrototypeData['todayMood'];
    if (LEGACY_MOOD_MAP[raw]) return LEGACY_MOOD_MAP[raw];
  }
  return DEFAULT_PROTOTYPE_DATA.todayMood;
}

export function loadPrototypeData(): StudentPrototypeData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PROTOTYPE_DATA);
    const parsed = JSON.parse(raw) as Partial<StudentPrototypeData>;
    const normalizedHistory = Array.isArray(parsed.moodHistory)
      ? parsed.moodHistory.map((m) => ({
          ...m,
          mood: normalizeMood(m.mood),
        }))
      : structuredClone(DEFAULT_PROTOTYPE_DATA.moodHistory);

    return {
      ...structuredClone(DEFAULT_PROTOTYPE_DATA),
      ...parsed,
      todayMood: normalizeMood(parsed.todayMood),
      moodHistory: normalizedHistory,
      settings: {
        ...DEFAULT_PROTOTYPE_DATA.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_PROTOTYPE_DATA);
  }
}

export function savePrototypeData(data: StudentPrototypeData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors in demo
  }
}

export function resetPrototypeData(): StudentPrototypeData {
  const fresh = structuredClone(DEFAULT_PROTOTYPE_DATA);
  savePrototypeData(fresh);
  try {
    window.localStorage.removeItem(MOCK_BACKEND_KEY);
  } catch {
    // ignore
  }
  return fresh;
}

// ---------------------------------------------------------------------------
// Frontend-only mock backend fallback (used automatically when FastAPI is offline)
// ---------------------------------------------------------------------------

export const MOCK_PERSONAS: DemoPersona[] = [
  { persona_key: 'student_maya', display_name: 'Maya Lin', role: 'student', lane: null, lane_label: null },
  { persona_key: 'student_liam', display_name: 'Liam Patel', role: 'student', lane: null, lane_label: null },
  { persona_key: 'staff_advising', display_name: 'Jordan Alvarez', role: 'staff', lane: 'academic_advising', lane_label: 'Academic Advising' },
  { persona_key: 'staff_counseling', display_name: 'Dr. Priya Nair', role: 'staff', lane: 'counseling', lane_label: 'Counseling' },
  { persona_key: 'staff_finaid', display_name: 'Elena Brooks', role: 'staff', lane: 'financial_aid', lane_label: 'Financial Aid' },
  { persona_key: 'staff_peer', display_name: 'Samira Chen', role: 'staff', lane: 'peer_pod', lane_label: 'Peer Pod' },
];

const MOCK_MAYA_SIGNALS = [
  { day_index: 1, day_label: 'Day 1', sleep_drift: 0, sentiment: 0.4, withdrawal: 0, deadline_pressure: 0, is_missing: false, daily_points: 0, sustained_score: 0, tier: 1, reason: 'Sustained score is 0 (< 5) and sleep drift streak is below 3 days (Tier 1).' },
  { day_index: 2, day_label: 'Day 2', sleep_drift: 0, sentiment: 0.2, withdrawal: 0, deadline_pressure: 1, is_missing: false, daily_points: 1, sustained_score: 0, tier: 1, reason: 'Sustained score is 0 (< 5) and sleep drift streak is below 3 days (Tier 1).' },
  { day_index: 3, day_label: 'Day 3', sleep_drift: 1, sentiment: 0.0, withdrawal: 0, deadline_pressure: 1, is_missing: false, daily_points: 2, sustained_score: 1, tier: 1, reason: 'Sustained score is 1 (< 5) and sleep drift streak is below 3 days (Tier 1).' },
  { day_index: 4, day_label: 'Day 4', sleep_drift: 2, sentiment: -0.5, withdrawal: 1, deadline_pressure: 2, is_missing: false, daily_points: 6, sustained_score: 2, tier: 1, reason: 'Single-day points reached 6, but sustained score is 2 (< 5); one difficult day stays at Tier 1.' },
  { day_index: 5, day_label: 'Day 5', sleep_drift: 2, sentiment: -0.5, withdrawal: 2, deadline_pressure: 2, is_missing: false, daily_points: 7, sustained_score: 6, tier: 2, reason: 'Prototype check-in rule triggered Tier 2: sustained score is 6 (>= 5) across today and yesterday.' },
  { day_index: 6, day_label: 'Day 6', sleep_drift: 2, sentiment: -0.5, withdrawal: 1, deadline_pressure: 2, is_missing: false, daily_points: 6, sustained_score: 6, tier: 2, reason: 'Prototype check-in rule triggered Tier 2: sustained score is 6 (>= 5) and sleep drift has been >= 2 for three consecutive days.' },
  { day_index: 7, day_label: 'Day 7', sleep_drift: 1, sentiment: 0.0, withdrawal: 1, deadline_pressure: 1, is_missing: false, daily_points: 3, sustained_score: 3, tier: 1, reason: 'Sustained score is 3 (< 5) and sleep drift streak is below 3 days (Tier 1).' },
];

const LANE_LABEL_MAP: Record<LaneSlug, string> = {
  academic_advising: 'Academic Advising',
  counseling: 'Counseling',
  financial_aid: 'Financial Aid',
  peer_pod: 'Peer Pod',
};

const LANE_STAFF_MAP: Record<LaneSlug, string> = {
  academic_advising: 'Jordan Alvarez',
  counseling: 'Dr. Priya Nair',
  financial_aid: 'Elena Brooks',
  peer_pod: 'Samira Chen',
};

const MOCK_SLOTS: StaffSlot[] = [
  { id: 'slot-adv-1', lane: 'academic_advising', label: 'Tomorrow, 10:30 AM - 11:00 AM (Advising Room 204 / Video)', start_time: '10:30', end_time: '11:00' },
  { id: 'slot-adv-2', lane: 'academic_advising', label: 'Tomorrow, 2:00 PM - 2:30 PM (Video Check-In)', start_time: '14:00', end_time: '14:30' },
  { id: 'slot-coun-1', lane: 'counseling', label: 'Tomorrow, 11:15 AM - 11:45 AM (Wellness Intake / Video)', start_time: '11:15', end_time: '11:45' },
  { id: 'slot-coun-2', lane: 'counseling', label: 'Tomorrow, 3:30 PM - 4:00 PM (Student Care Suite 102)', start_time: '15:30', end_time: '16:00' },
  { id: 'slot-fin-1', lane: 'financial_aid', label: 'Tomorrow, 1:00 PM - 1:30 PM (Aid Drop-In Desk)', start_time: '13:00', end_time: '13:30' },
  { id: 'slot-peer-1', lane: 'peer_pod', label: 'Tomorrow, 4:15 PM - 4:45 PM (Peer Commons / Chat)', start_time: '16:15', end_time: '16:45' },
];

interface MockBackendState {
  receipts: TrustReceipt[];
  cases: StaffCaseDetail[];
  bookedSlotIds: string[];
  crisisPlan: CrisisPlan | null;
}

function defaultMockBackendState(): MockBackendState {
  const now = new Date().toISOString();
  const expires = new Date(Date.now() + 7 * 86400 * 1000).toISOString();
  return {
    receipts: [
      {
        passport_id: 'cp-demo-maya-01',
        care_card_id: 'cc-demo-maya-01',
        student_id: 'student-maya',
        created_at: now,
        expires_at: expires,
        revoked_at: null,
        is_active: true,
        grants: [
          {
            lane: 'academic_advising',
            lane_label: 'Academic Advising',
            allow_context: false,
            allow_key_stressors: true,
            allow_requested_support: true,
            allow_trend: false,
            granted_fields: ['key_stressors', 'requested_support'],
            case_id: 'case-demo-adv-1',
            case_reference: 'PB-2026-0001',
            case_status: 'New',
          },
          {
            lane: 'counseling',
            lane_label: 'Counseling',
            allow_context: true,
            allow_key_stressors: false,
            allow_requested_support: false,
            allow_trend: true,
            granted_fields: ['context', 'seven_day_trend'],
            case_id: 'case-demo-coun-1',
            case_reference: 'PB-2026-0002',
            case_status: 'New',
          },
        ],
        appointments: [],
        audit_history: [
          {
            id: 1,
            case_id: 'case-demo-adv-1',
            actor_name: 'Maya Lin',
            actor_lane: 'academic_advising',
            actor_lane_label: 'Academic Advising',
            action: 'consent_granted',
            disclosed_fields: ['key_stressors', 'requested_support'],
            created_at: now,
          },
          {
            id: 2,
            case_id: 'case-demo-coun-1',
            actor_name: 'Maya Lin',
            actor_lane: 'counseling',
            actor_lane_label: 'Counseling',
            action: 'consent_granted',
            disclosed_fields: ['context', 'seven_day_trend'],
            created_at: now,
          },
        ],
      },
    ],
    cases: [
      {
        case_id: 'case-demo-adv-1',
        reference_code: 'PB-2026-0001',
        student_display_name: 'Maya Lin',
        lane: 'academic_advising',
        lane_label: 'Academic Advising',
        status: 'New',
        assigned_staff_name: 'Jordan Alvarez',
        consent_expires_at: expires,
        granted_fields: ['key_stressors', 'requested_support'],
        key_stressors: 'Sleep disruption and competing coursework deadlines.',
        requested_support: 'Could an adviser help me plan my next two deadlines?',
        suggested_slot: MOCK_SLOTS[0],
        available_slots: MOCK_SLOTS.filter((s) => s.lane === 'academic_advising'),
      },
      {
        case_id: 'case-demo-coun-1',
        reference_code: 'PB-2026-0002',
        student_display_name: 'Maya Lin',
        lane: 'counseling',
        lane_label: 'Counseling',
        status: 'New',
        assigned_staff_name: 'Dr. Priya Nair',
        consent_expires_at: expires,
        granted_fields: ['context', 'seven_day_trend'],
        context: 'Two consecutive days of elevated strain across daily wellness signals. Sleep drift has been elevated across consecutive days.',
        trend: MOCK_MAYA_SIGNALS,
        suggested_slot: MOCK_SLOTS[2],
        available_slots: MOCK_SLOTS.filter((s) => s.lane === 'counseling'),
      },
    ],
    bookedSlotIds: [],
    crisisPlan: null,
  };
}

function loadMockBackend(): MockBackendState {
  try {
    const raw = window.localStorage.getItem(MOCK_BACKEND_KEY);
    if (!raw) {
      const fresh = defaultMockBackendState();
      window.localStorage.setItem(MOCK_BACKEND_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as MockBackendState;
  } catch {
    return defaultMockBackendState();
  }
}

function saveMockBackend(state: MockBackendState): void {
  try {
    window.localStorage.setItem(MOCK_BACKEND_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function mockSessionForPersona(personaKey: string): SessionInfo {
  const found = MOCK_PERSONAS.find((p) => p.persona_key === personaKey) ?? MOCK_PERSONAS[0];
  return {
    token: `mock-token-${found.persona_key}`,
    user_id: found.persona_key.replace('_', '-'),
    display_name: found.display_name,
    role: found.role,
    lane: found.lane,
    lane_label: found.lane_label,
    persona_key: found.persona_key,
  };
}

export function mockTimeline(day: number, session: SessionInfo | null): TimelineResponse {
  const clamped = Math.max(1, Math.min(7, day));
  const visible = MOCK_MAYA_SIGNALS.slice(0, clamped);
  return {
    student_id: session?.user_id ?? 'student-maya',
    student_name: session?.display_name ?? 'Maya Lin',
    selected_day: clamped,
    current_day: visible[visible.length - 1],
    visible_days: visible,
    upcoming_days: Array.from({ length: 7 - clamped }, (_, i) => `Day ${clamped + i + 1}`),
    prototype_rule_note:
      'Prototype check-in rule: daily points = min(8, sleep + withdrawal + deadline + 2 * max(0, -sentiment)); sustained score = lower of today and yesterday (0 without both). Tier 2 triggers at sustained >= 5 or sleep drift >= 2 for 3 consecutive days.',
  };
}

export function mockPreviewCareCard(input: {
  context: string;
  key_stressors: string;
  requested_support: string;
  expires_at: string;
  grants: Array<{
    lane: LaneSlug;
    allow_context: boolean;
    allow_key_stressors: boolean;
    allow_requested_support: boolean;
    allow_trend: boolean;
  }>;
}): PreviewProjection[] {
  return input.grants.map((g) => {
    const fields: string[] = [];
    if (g.allow_context) fields.push('context');
    if (g.allow_key_stressors) fields.push('key_stressors');
    if (g.allow_requested_support) fields.push('requested_support');
    if (g.allow_trend) fields.push('seven_day_trend');

    const proj: PreviewProjection = {
      lane: g.lane,
      lane_label: LANE_LABEL_MAP[g.lane],
      consent_expires_at: input.expires_at,
      granted_fields: fields,
    };
    if (g.allow_context) proj.context = input.context;
    if (g.allow_key_stressors) proj.key_stressors = input.key_stressors;
    if (g.allow_requested_support) proj.requested_support = input.requested_support;
    if (g.allow_trend) proj.trend = MOCK_MAYA_SIGNALS;
    return proj;
  });
}

export function mockApproveCareCard(input: {
  context: string;
  key_stressors: string;
  requested_support: string;
  expires_at: string;
  grants: Array<{
    lane: LaneSlug;
    allow_context: boolean;
    allow_key_stressors: boolean;
    allow_requested_support: boolean;
    allow_trend: boolean;
  }>;
}): {
  care_card_id: string;
  passport_id: string;
  expires_at: string;
  cases: StaffCaseSummary[];
  idempotent_replay: boolean;
} {
  const db = loadMockBackend();
  const now = new Date().toISOString();
  const cardId = `cc-${Date.now().toString(36)}`;
  const passportId = `cp-${Date.now().toString(36)}`;
  const createdSummaries: StaffCaseSummary[] = [];
  const grantItems: TrustReceipt['grants'] = [];
  const audits: TrustReceipt['audit_history'] = [];

  input.grants.forEach((g, idx) => {
    const caseNum = db.cases.length + idx + 1;
    const ref = `PB-2026-${String(caseNum).padStart(4, '0')}`;
    const caseId = `case-${Date.now().toString(36)}-${idx}`;
    const fields: string[] = [];
    if (g.allow_context) fields.push('context');
    if (g.allow_key_stressors) fields.push('key_stressors');
    if (g.allow_requested_support) fields.push('requested_support');
    if (g.allow_trend) fields.push('seven_day_trend');

    const laneSlots = MOCK_SLOTS.filter((s) => s.lane === g.lane && !db.bookedSlotIds.includes(s.id));
    const detail: StaffCaseDetail = {
      case_id: caseId,
      reference_code: ref,
      student_display_name: 'Maya Lin',
      lane: g.lane,
      lane_label: LANE_LABEL_MAP[g.lane],
      status: 'New',
      assigned_staff_name: LANE_STAFF_MAP[g.lane],
      consent_expires_at: input.expires_at,
      granted_fields: fields,
      ...(g.allow_context ? { context: input.context } : {}),
      ...(g.allow_key_stressors ? { key_stressors: input.key_stressors } : {}),
      ...(g.allow_requested_support ? { requested_support: input.requested_support } : {}),
      ...(g.allow_trend ? { trend: MOCK_MAYA_SIGNALS } : {}),
      suggested_slot: laneSlots[0],
      available_slots: laneSlots,
    };
    db.cases.unshift(detail);

    createdSummaries.push({
      case_id: caseId,
      reference_code: ref,
      student_display_name: 'Maya Lin',
      lane: g.lane,
      lane_label: LANE_LABEL_MAP[g.lane],
      status: 'New',
      consent_expires_at: input.expires_at,
      granted_fields: fields,
      created_at: now,
      ...(g.allow_context ? { context: input.context } : {}),
      ...(g.allow_key_stressors ? { key_stressors: input.key_stressors } : {}),
      ...(g.allow_requested_support ? { requested_support: input.requested_support } : {}),
    });

    grantItems.push({
      lane: g.lane,
      lane_label: LANE_LABEL_MAP[g.lane],
      allow_context: g.allow_context,
      allow_key_stressors: g.allow_key_stressors,
      allow_requested_support: g.allow_requested_support,
      allow_trend: g.allow_trend,
      granted_fields: fields,
      case_id: caseId,
      case_reference: ref,
      case_status: 'New',
    });

    audits.push({
      id: Date.now() + idx,
      case_id: caseId,
      actor_name: 'Maya Lin',
      actor_lane: g.lane,
      actor_lane_label: LANE_LABEL_MAP[g.lane],
      action: 'consent_granted',
      disclosed_fields: fields,
      created_at: now,
    });
  });

  db.receipts.unshift({
    passport_id: passportId,
    care_card_id: cardId,
    student_id: 'student-maya',
    created_at: now,
    expires_at: input.expires_at,
    revoked_at: null,
    is_active: true,
    grants: grantItems,
    appointments: [],
    audit_history: audits,
  });

  saveMockBackend(db);
  return {
    care_card_id: cardId,
    passport_id: passportId,
    expires_at: input.expires_at,
    cases: createdSummaries,
    idempotent_replay: false,
  };
}

export function mockListReceipts(): TrustReceipt[] {
  return loadMockBackend().receipts;
}

export function mockRevokeReceipt(passportId: string): TrustReceipt {
  const db = loadMockBackend();
  const now = new Date().toISOString();
  const target = db.receipts.find((r) => r.passport_id === passportId) ?? db.receipts[0];
  if (target) {
    target.revoked_at = now;
    target.is_active = false;
    target.audit_history.push({
      id: Date.now(),
      actor_name: 'Maya Lin',
      action: 'consent_revoked',
      disclosed_fields: target.grants.map((g) => g.lane),
      created_at: now,
    });
    const revokedIds = new Set(target.grants.map((g) => g.case_id));
    db.cases = db.cases.filter((c) => !revokedIds.has(c.case_id));
    saveMockBackend(db);
  }
  return target;
}

export function mockListStaffCases(lane: LaneSlug | null): StaffCaseSummary[] {
  const db = loadMockBackend();
  const activeCaseIds = new Set(
    db.receipts
      .filter((r) => r.is_active)
      .flatMap((r) => r.grants.map((g) => g.case_id))
  );
  return db.cases
    .filter((c) => (!lane || c.lane === lane) && activeCaseIds.has(c.case_id))
    .map((c) => ({
      case_id: c.case_id,
      reference_code: c.reference_code,
      student_display_name: c.student_display_name,
      lane: c.lane,
      lane_label: c.lane_label,
      status: c.status,
      consent_expires_at: c.consent_expires_at,
      scheduled_slot_label: c.scheduled_slot_label,
      granted_fields: c.granted_fields,
      created_at: new Date().toISOString(),
      ...(c.context !== undefined ? { context: c.context } : {}),
      ...(c.key_stressors !== undefined ? { key_stressors: c.key_stressors } : {}),
      ...(c.requested_support !== undefined ? { requested_support: c.requested_support } : {}),
    }));
}

export function mockGetStaffCaseDetail(caseId: string): StaffCaseDetail | null {
  const db = loadMockBackend();
  const found = db.cases.find((c) => c.case_id === caseId);
  if (!found) return null;
  const receipt = db.receipts.find((r) => r.grants.some((g) => g.case_id === caseId));
  if (receipt && !receipt.is_active) return null;

  if (receipt) {
    receipt.audit_history.push({
      id: Date.now(),
      case_id: caseId,
      actor_name: found.assigned_staff_name,
      actor_lane: found.lane,
      actor_lane_label: found.lane_label,
      action: 'case_viewed',
      disclosed_fields: found.granted_fields,
      created_at: new Date().toISOString(),
    });
    saveMockBackend(db);
  }
  return {
    ...found,
    available_slots: MOCK_SLOTS.filter((s) => s.lane === found.lane && !db.bookedSlotIds.includes(s.id)),
  };
}

export function mockConfirmStaffSlot(caseId: string, slotId: string): StaffCaseDetail | null {
  const db = loadMockBackend();
  const found = db.cases.find((c) => c.case_id === caseId);
  const slot = MOCK_SLOTS.find((s) => s.id === slotId);
  if (!found || !slot) return null;

  db.bookedSlotIds.push(slot.id);
  found.scheduled_slot_label = slot.label;
  if (found.status === 'New') found.status = 'Contact scheduled';
  found.available_slots = MOCK_SLOTS.filter((s) => s.lane === found.lane && !db.bookedSlotIds.includes(s.id));

  const receipt = db.receipts.find((r) => r.grants.some((g) => g.case_id === caseId));
  if (receipt) {
    const grant = receipt.grants.find((g) => g.case_id === caseId);
    if (grant) {
      grant.case_status = found.status;
      grant.scheduled_slot_label = slot.label;
    }
    receipt.appointments.push({
      case_id: found.case_id,
      case_reference: found.reference_code,
      lane: found.lane,
      lane_label: found.lane_label,
      staff_name: found.assigned_staff_name,
      slot_label: slot.label,
      status: found.status,
    });
    receipt.audit_history.push({
      id: Date.now(),
      case_id: caseId,
      actor_name: found.assigned_staff_name,
      actor_lane: found.lane,
      actor_lane_label: found.lane_label,
      action: 'slot_confirmed',
      disclosed_fields: ['appointment_slot'],
      created_at: new Date().toISOString(),
    });
  }
  saveMockBackend(db);
  return found;
}

export function mockUpdateStaffStatus(
  caseId: string,
  status: 'New' | 'Contact scheduled' | 'Closed'
): StaffCaseDetail | null {
  const db = loadMockBackend();
  const found = db.cases.find((c) => c.case_id === caseId);
  if (!found) return null;
  found.status = status;
  const receipt = db.receipts.find((r) => r.grants.some((g) => g.case_id === caseId));
  if (receipt) {
    const grant = receipt.grants.find((g) => g.case_id === caseId);
    if (grant) grant.case_status = status;
    receipt.audit_history.push({
      id: Date.now(),
      case_id: caseId,
      actor_name: found.assigned_staff_name,
      actor_lane: found.lane,
      actor_lane_label: found.lane_label,
      action: 'status_updated',
      disclosed_fields: [status],
      created_at: new Date().toISOString(),
    });
  }
  saveMockBackend(db);
  return found;
}

export function mockUrgentHelpOverview(): UrgentHelpOverview {
  const db = loadMockBackend();
  return {
    resources: [
      {
        id: 'tele-manas',
        title: 'Tele-MANAS (National 24/7 Helpline)',
        contact: 'Call 14416 or 1-800-891-4416 (24/7 free, confidential)',
        configured: true,
        availability: 'External public service; PulseBridge never places automatic calls or shares chat transcripts.',
        kind: 'national',
      },
      {
        id: 'kiran-helpline',
        title: 'KIRAN Mental Health Helpline',
        contact: 'Call 1800-599-0019 (24/7 national helpline)',
        configured: true,
        availability: 'External public service; free and confidential human support.',
        kind: 'national',
      },
      {
        id: 'aasra-helpline',
        title: 'AASRA Crisis Support',
        contact: 'Call +91 9820466726 (24/7 emotional crisis helpline)',
        configured: true,
        availability: 'External public service; PulseBridge never shares raw chat transcripts.',
        kind: 'national',
      },
      {
        id: 'campus-crisis-line',
        title: 'Campus After-Hours Crisis Support',
        contact: 'Unconfigured in local prototype',
        configured: false,
        availability: 'Replace with campus counseling 24/7 number before deployment.',
        kind: 'campus',
      },
      {
        id: 'campus-dean-on-call',
        title: 'Campus Care / Dean on Call',
        contact: 'Unconfigured in local prototype',
        configured: false,
        availability: 'Connect to campus care office directory before deployment.',
        kind: 'campus',
      },
      {
        id: 'national-988',
        title: '988 Suicide & Crisis Lifeline (US)',
        contact: 'Call or text 988 (official US national resource)',
        configured: true,
        availability: 'External public service; PulseBridge does not place automatic calls.',
        kind: 'regional',
      },
      {
        id: 'crisis-text-line',
        title: 'Crisis Text Line (US)',
        contact: 'Text HOME to 741741 (official US text resource)',
        configured: true,
        availability: 'External public service; PulseBridge never sends automatic messages.',
        kind: 'regional',
      },
    ],
    crisis_plan: db.crisisPlan,
    demo_notice:
      'Prototype safety notice: PulseBridge never places real calls, text messages, or emergency dispatches automatically. Actions authorized in a Crisis Plan are simulated locally in this demo.',
  };
}

export function mockSaveCrisisPlan(input: {
  enabled: boolean;
  authorized_action: string;
  authorized_recipient: string;
  notes: string;
}): CrisisPlan {
  const db = loadMockBackend();
  const plan: CrisisPlan = {
    id: db.crisisPlan?.id ?? 'plan-demo-1',
    student_id: 'student-maya',
    enabled: input.enabled,
    authorized_action: input.authorized_action,
    authorized_recipient: input.authorized_recipient,
    notes: input.notes,
    updated_at: new Date().toISOString(),
  };
  db.crisisPlan = plan;
  saveMockBackend(db);
  return plan;
}

export function mockClearCrisisPlan(): void {
  const db = loadMockBackend();
  db.crisisPlan = null;
  saveMockBackend(db);
}

export function mockSimulateCrisisPlan() {
  const db = loadMockBackend();
  const plan = db.crisisPlan;
  if (!plan) {
    throw new Error('No active pre-authorized crisis plan exists.');
  }
  return {
    simulated: true,
    authorized_action: plan.authorized_action,
    authorized_recipient: plan.authorized_recipient,
    message: `Simulated demo outcome only: recorded intent to '${plan.authorized_action}' with '${plan.authorized_recipient}'. No real call, message, or dispatch was triggered.`,
    timestamp: new Date().toISOString(),
  };
}
