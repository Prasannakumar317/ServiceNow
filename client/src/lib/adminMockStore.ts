import type {
  AdminManagedResource,
  AdminManagedUser,
  CounsellorReferralCase,
  NotificationAudience,
  SimulatedNotification,
  WelfareAlertRecord,
} from '../types';

export const ROLE_STORE_KEY = 'pulsebridge_role_dashboards_v1';
export const NOTIFICATIONS_KEY = 'pulsebridge_notifications_v1';

export interface RoleDashboardsState {
  counsellorCases: CounsellorReferralCase[];
  welfareAlerts: WelfareAlertRecord[];
  adminUsers: AdminManagedUser[];
  adminResources: AdminManagedResource[];
}

export const DEFAULT_ROLE_DASHBOARDS_STATE: RoleDashboardsState = {
  counsellorCases: [
    {
      id: 'c-ref-101',
      referenceCode: 'PB-2026-0101',
      studentName: 'Maya Lin',
      yearMajor: '2nd Year · Computer Science',
      receivedAt: 'Today, 08:40 AM',
      stage: 'New Referral',
      urgencyLabel: 'Tier 2 Recommended',
      careCard: {
        situationSummary:
          'Consistent fatigue and strain over the past 4–5 days alongside competing midterm deadlines.',
        keyStressors: 'Sleep disruption (~5 hrs/night) and two overlapping project deadlines.',
        routinePattern: 'Late-night study sessions after 1 AM; pulling back from usual study group.',
        requestedSupport: 'Brief wellness intake and practical advice on pacing exam stress.',
      },
      privateNotes: [],
      trendDays: [
        { day_index: 1, day_label: 'Day 1', sleep_drift: 0, sentiment: 0.4, withdrawal: 0, deadline_pressure: 0, daily_points: 0, sustained_score: 0, is_missing: false },
        { day_index: 2, day_label: 'Day 2', sleep_drift: 0, sentiment: 0.2, withdrawal: 0, deadline_pressure: 1, daily_points: 1, sustained_score: 0, is_missing: false },
        { day_index: 3, day_label: 'Day 3', sleep_drift: 1, sentiment: 0.0, withdrawal: 0, deadline_pressure: 1, daily_points: 2, sustained_score: 1, is_missing: false },
        { day_index: 4, day_label: 'Day 4', sleep_drift: 2, sentiment: -0.5, withdrawal: 1, deadline_pressure: 2, daily_points: 6, sustained_score: 2, is_missing: false },
        { day_index: 5, day_label: 'Day 5', sleep_drift: 2, sentiment: -0.5, withdrawal: 2, deadline_pressure: 2, daily_points: 7, sustained_score: 6, is_missing: false },
      ],
    },
    {
      id: 'c-ref-102',
      referenceCode: 'PB-2026-0098',
      studentName: 'Noah Brooks',
      yearMajor: '3rd Year · Economics',
      receivedAt: 'Yesterday, 4:15 PM',
      stage: 'Pending',
      urgencyLabel: 'Student Requested',
      careCard: {
        situationSummary: 'Feeling isolated after moving off-campus and struggling to keep sleep regular.',
        keyStressors: 'Loneliness, commute fatigue, and trouble concentrating in morning seminars.',
        routinePattern: 'Irregular meal times and missed two morning lectures this week.',
        requestedSupport: 'Short 30-minute conversation about campus connection & sleep habits.',
      },
      privateNotes: ['Reviewed Care Card; awaiting student slot confirmation.'],
    },
    {
      id: 'c-ref-103',
      referenceCode: 'PB-2026-0094',
      studentName: 'Aisha Verma',
      yearMajor: '1st Year · Biology',
      receivedAt: 'Dec 10, 11:20 AM',
      stage: 'Active',
      urgencyLabel: 'Tier 2 Recommended',
      careCard: {
        situationSummary: 'Homesickness and anxiety around first-semester lab practicals.',
        keyStressors: 'Family expectations and feeling behind in organic chemistry lab.',
        routinePattern: 'Sleeping 6h; still attending classes and eating in dining hall.',
        requestedSupport: 'Bi-weekly check-in and coping strategies for lab anxiety.',
      },
      appointmentSlot: 'Tomorrow, 11:15 AM - 11:45 AM (Wellness Intake / Video)',
      privateNotes: [
        'Session 1 completed: student responded well to structured study boundaries and Peer Pod intro.',
      ],
    },
    {
      id: 'c-ref-104',
      referenceCode: 'PB-2026-0087',
      studentName: 'Ethan Morales',
      yearMajor: '4th Year · Architecture',
      receivedAt: 'Dec 06, 2:00 PM',
      stage: 'Resolved',
      urgencyLabel: 'Follow-Up',
      careCard: {
        situationSummary: 'Studio critique burnout during final portfolio review week.',
        keyStressors: 'Exhaustion and deadline compression before jury day.',
        routinePattern: 'Restored 7.5h sleep schedule after portfolio submission.',
        requestedSupport: 'One-time decompression check-in and boundary planning.',
      },
      appointmentSlot: 'Completed · Dec 08, 3:30 PM',
      privateNotes: [
        'Student feeling grounded post-review. Agreed on follow-up via Peer Pod if needed. Case closed.',
      ],
    },
  ],
  welfareAlerts: [
    {
      id: 'wa-304',
      referenceCode: 'PB-WELFARE-004',
      studentName: 'Liam Patel',
      program: '2nd Year · Mathematics',
      minimalMessage:
        'Multi-day sleep disruption and missed check-in pattern flagged for gentle welfare outreach. Private AI chats remain hidden.',
      durationSummary: '4 consecutive days elevated',
      status: 'Pending Review',
      assignedPersonnel: 'Unassigned',
      detectedAt: 'Today, 07:50 AM',
    },
    {
      id: 'wa-302',
      referenceCode: 'PB-WELFARE-002',
      studentName: 'Daniel Kim',
      program: '3rd Year · Mechanical Eng.',
      minimalMessage:
        'Persistent withdrawal and multi-day sleep disruption signal flagged for gentle human outreach. No chat transcripts included.',
      durationSummary: '5 consecutive days elevated',
      status: 'Acknowledged',
      assignedPersonnel: 'Dr. Priya Nair (Counselling)',
      detectedAt: 'Yesterday, 6:10 PM',
    },
    {
      id: 'wa-303',
      referenceCode: 'PB-WELFARE-001',
      studentName: 'Sofia Patel',
      program: '1st Year · Psychology',
      minimalMessage:
        'High-concern pattern resolved after consented warm handoff to Campus Counseling.',
      durationSummary: 'Resolved within 18 hours',
      status: 'Resolved',
      assignedPersonnel: 'Jordan Alvarez (Welfare & Advising)',
      detectedAt: 'Dec 08, 9:30 AM',
    },
  ],
  adminUsers: [
    { id: 'u-1', name: 'Maya Lin', email: 'maya.lin@campus.edu', role: 'Student', department: 'Computer Science', status: 'Active' },
    { id: 'u-2', name: 'Liam Patel', email: 'liam.patel@campus.edu', role: 'Student', department: 'Mathematics', status: 'Active' },
    { id: 'u-3', name: 'Dr. Priya Nair', email: 'p.nair@campus.edu', role: 'Counsellor', department: 'Campus Counseling', status: 'Active' },
    { id: 'u-4', name: 'Dr. Marcus Reid', email: 'm.reid@campus.edu', role: 'Counsellor', department: 'Campus Counseling', status: 'Active' },
    { id: 'u-5', name: 'Jordan Alvarez', email: 'j.alvarez@campus.edu', role: 'Welfare Admin', department: 'Student Welfare & Advising', status: 'Active' },
    { id: 'u-6', name: 'Elena Brooks', email: 'e.brooks@campus.edu', role: 'Welfare Admin', department: 'Financial Aid Support', status: 'Active' },
    { id: 'u-7', name: 'Campus Ops Admin', email: 'ops.admin@campus.edu', role: 'Super Admin', department: 'Wellbeing Operations', status: 'Active' },
  ],
  adminResources: [
    { id: 'ar-1', title: 'Campus Counseling Center (Intake)', category: 'Clinical', contact: 'Care Suite 102 / Video', availability: 'Mon–Fri · 9 AM – 6 PM', status: 'Published' },
    { id: 'ar-2', title: 'Academic Advising Deadline Desk', category: 'Campus', contact: 'Advising Hall 204', availability: 'Mon–Fri · 10 AM – 5 PM', status: 'Published' },
    { id: 'ar-3', title: 'Emergency Student Micro-Grants', category: 'Financial', contact: 'aid-support@campus.edu', availability: '48-hour review', status: 'Published' },
    { id: 'ar-4', title: '24/7 Campus After-Hours Care Line', category: 'Emergency', contact: 'Ext. 4911 (Demo)', availability: '24/7 On-Call', status: 'Published' },
  ],
};

export const DEFAULT_NOTIFICATIONS: SimulatedNotification[] = [
  {
    id: 'notif-1',
    type: 'referral_received',
    title: 'Counselling referral received',
    message: 'Maya Lin approved Care Card PB-2026-0101 for Campus Counseling (zero chat transcripts).',
    timestamp: 'Just now',
    read: false,
    audiences: ['counsellor', 'super_admin'],
  },
  {
    id: 'notif-2',
    type: 'appointment_scheduled',
    title: 'Appointment scheduled',
    message: 'Aisha Verma confirmed Tomorrow, 11:15 AM - 11:45 AM with Dr. Priya Nair.',
    timestamp: '18 min ago',
    read: false,
    audiences: ['student', 'counsellor'],
  },
  {
    id: 'notif-3',
    type: 'tier3_alert_created',
    title: 'Tier 3 alert created',
    message: 'Minimal confidential alert PB-WELFARE-003 queued for Welfare Admin review.',
    timestamp: '35 min ago',
    read: false,
    audiences: ['welfare_admin', 'super_admin'],
  },
  {
    id: 'notif-4',
    type: 'welfare_acknowledged',
    title: 'Welfare alert acknowledged',
    message: 'Jordan Alvarez acknowledged PB-WELFARE-002 and assigned Dr. Priya Nair.',
    timestamp: '1 hr ago',
    read: true,
    audiences: ['welfare_admin', 'super_admin', 'counsellor'],
  },
];

export function loadRoleDashboardsState(): RoleDashboardsState {
  try {
    const raw = window.localStorage.getItem(ROLE_STORE_KEY);
    if (!raw) return structuredClone(DEFAULT_ROLE_DASHBOARDS_STATE);
    const parsed = JSON.parse(raw) as Partial<RoleDashboardsState>;
    return {
      counsellorCases: parsed.counsellorCases ?? structuredClone(DEFAULT_ROLE_DASHBOARDS_STATE.counsellorCases),
      welfareAlerts: parsed.welfareAlerts ?? structuredClone(DEFAULT_ROLE_DASHBOARDS_STATE.welfareAlerts),
      adminUsers: parsed.adminUsers ?? structuredClone(DEFAULT_ROLE_DASHBOARDS_STATE.adminUsers),
      adminResources: parsed.adminResources ?? structuredClone(DEFAULT_ROLE_DASHBOARDS_STATE.adminResources),
    };
  } catch {
    return structuredClone(DEFAULT_ROLE_DASHBOARDS_STATE);
  }
}

export function saveRoleDashboardsState(state: RoleDashboardsState): void {
  try {
    window.localStorage.setItem(ROLE_STORE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadNotifications(): SimulatedNotification[] {
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) return structuredClone(DEFAULT_NOTIFICATIONS);
    const parsed = JSON.parse(raw) as SimulatedNotification[];
    return Array.isArray(parsed) ? parsed : structuredClone(DEFAULT_NOTIFICATIONS);
  } catch {
    return structuredClone(DEFAULT_NOTIFICATIONS);
  }
}

export function saveNotifications(items: SimulatedNotification[]): void {
  try {
    window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function resetRoleDashboardsAndNotifications(): {
  roleState: RoleDashboardsState;
  notifications: SimulatedNotification[];
} {
  const roleState = structuredClone(DEFAULT_ROLE_DASHBOARDS_STATE);
  const notifications = structuredClone(DEFAULT_NOTIFICATIONS);
  saveRoleDashboardsState(roleState);
  saveNotifications(notifications);
  return { roleState, notifications };
}

export function buildNotification(
  type: SimulatedNotification['type'],
  title: string,
  message: string,
  audiences: NotificationAudience[]
): SimulatedNotification {
  return {
    id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    type,
    title,
    message,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    read: false,
    audiences,
  };
}
