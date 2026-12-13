export type Role = 'student' | 'staff';

export type LaneSlug =
  | 'academic_advising'
  | 'counseling'
  | 'financial_aid'
  | 'peer_pod';

export interface SessionInfo {
  token: string;
  user_id: string;
  display_name: string;
  role: Role;
  lane: LaneSlug | null;
  lane_label: string | null;
  persona_key: string;
}

export interface DemoPersona {
  persona_key: string;
  display_name: string;
  role: Role;
  lane: LaneSlug | null;
  lane_label: string | null;
}

export interface DailySignal {
  day_index: number;
  day_label: string;
  sleep_drift: number | null;
  sentiment: number | null;
  withdrawal: number | null;
  deadline_pressure: number | null;
  is_missing: boolean;
  daily_points: number | null;
  sustained_score: number;
  tier: number;
  reason: string;
}

export interface TimelineResponse {
  student_id: string;
  student_name: string;
  selected_day: number;
  current_day: DailySignal;
  visible_days: DailySignal[];
  upcoming_days: string[];
  prototype_rule_note: string;
}

export interface ChatMessage {
  id: string;
  sender: 'student' | 'pulsebridge';
  text: string;
  timestamp: string;
}

export interface LaneGrantInput {
  lane: LaneSlug;
  allow_context: boolean;
  allow_key_stressors: boolean;
  allow_requested_support: boolean;
  allow_trend: boolean;
}

export interface TrendPoint {
  day_index: number;
  day_label: string;
  sleep_drift: number | null;
  sentiment: number | null;
  withdrawal: number | null;
  deadline_pressure: number | null;
  daily_points: number | null;
  sustained_score: number;
  is_missing: boolean;
}

export interface PreviewProjection {
  lane: LaneSlug;
  lane_label: string;
  consent_expires_at: string;
  granted_fields: string[];
  context?: string;
  key_stressors?: string;
  requested_support?: string;
  trend?: TrendPoint[];
}

export interface StaffSlot {
  id: string;
  lane: LaneSlug;
  label: string;
  start_time: string;
  end_time: string;
}

export interface StaffCaseSummary {
  case_id: string;
  reference_code: string;
  student_display_name: string;
  lane: LaneSlug;
  lane_label: string;
  status: 'New' | 'Contact scheduled' | 'Closed';
  consent_expires_at: string;
  scheduled_slot_label?: string;
  granted_fields: string[];
  created_at: string;
  context?: string;
  key_stressors?: string;
  requested_support?: string;
}

export interface StaffCaseDetail {
  case_id: string;
  reference_code: string;
  student_display_name: string;
  lane: LaneSlug;
  lane_label: string;
  status: 'New' | 'Contact scheduled' | 'Closed';
  assigned_staff_name: string;
  consent_expires_at: string;
  granted_fields: string[];
  context?: string;
  key_stressors?: string;
  requested_support?: string;
  trend?: TrendPoint[];
  suggested_slot?: StaffSlot;
  available_slots: StaffSlot[];
  scheduled_slot_label?: string;
}

export interface GrantPermission {
  lane: LaneSlug;
  lane_label: string;
  allow_context: boolean;
  allow_key_stressors: boolean;
  allow_requested_support: boolean;
  allow_trend: boolean;
  granted_fields: string[];
  case_id?: string;
  case_reference?: string;
  case_status?: string;
  scheduled_slot_label?: string;
}

export interface AuditEntry {
  id: number;
  case_id?: string;
  actor_name: string;
  actor_lane?: string;
  actor_lane_label?: string;
  action: string;
  disclosed_fields: string[];
  created_at: string;
}

export interface TrustReceipt {
  passport_id: string;
  care_card_id: string;
  student_id: string;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
  is_active: boolean;
  grants: GrantPermission[];
  appointments: Array<{
    case_id: string;
    case_reference: string;
    lane: LaneSlug;
    lane_label: string;
    staff_name: string;
    slot_label: string;
    status: string;
  }>;
  audit_history: AuditEntry[];
}

export interface CrisisResource {
  id: string;
  title: string;
  contact: string;
  configured: boolean;
  availability: string;
  kind: string;
}

export interface CrisisPlan {
  id: string;
  student_id: string;
  enabled: boolean;
  authorized_action: string;
  authorized_recipient: string;
  notes: string;
  updated_at: string;
}

export interface UrgentHelpOverview {
  resources: CrisisResource[];
  crisis_plan: CrisisPlan | null;
  demo_notice: string;
}

export type DemoRoleId = 'student' | 'counsellor' | 'welfare_admin' | 'super_admin';

export type SupportRelationship =
  | 'Close Friend'
  | 'Peer / Classmate'
  | 'Family / Guardian'
  | 'RA / Campus Mentor'
  | 'Other';

export interface SupportContact {
  id: string;
  name: string;
  contactInfo: string;
  relationship: SupportRelationship;
  createdAt: string;
}

export type MoodLevel = 'Very Low' | 'Low' | 'Okay' | 'Good' | 'Very Good';

export type StressLevel = 'Low' | 'Moderate' | 'High' | 'Very High';

export type ConcentrationLevel = 'Scattered' | 'Fair' | 'Steady' | 'Focused';

export interface MoodEntry {
  id: string;
  dateLabel: string;
  isoDate?: string;
  mood: MoodLevel;
  energy: number; // 1..5
  sleepHours: number;
  stressLevel?: StressLevel;
  concentration?: ConcentrationLevel;
  routine?: string[];
  tags: string[];
  note: string;
}

export interface CompanionConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type DemoScenarioId =
  | 'normal_student'
  | 'temp_low_mood'
  | 'tier2_recommended'
  | 'tier2_declined'
  | 'tier3_concern'
  | 'exam_stress'
  | 'urgent_help';

export type WelfareAlertStatus = 'Pending Review' | 'Reviewing' | 'Outreach Initiated';

export interface WelfareAlert {
  id: string;
  studentName: string;
  referenceCode: string;
  minimalMessage: string;
  status: WelfareAlertStatus;
  detectedAt: string;
  scenarioId: DemoScenarioId;
}

export type CounsellorCaseStage = 'New Referral' | 'Pending' | 'Active' | 'Resolved';

export interface CounsellorReferralCase {
  id: string;
  referenceCode: string;
  studentName: string;
  yearMajor: string;
  receivedAt: string;
  stage: CounsellorCaseStage;
  urgencyLabel: 'Tier 2 Recommended' | 'Student Requested' | 'Follow-Up';
  careCard: {
    situationSummary: string;
    keyStressors: string;
    routinePattern: string;
    requestedSupport: string;
  };
  appointmentSlot?: string;
  privateNotes: string[];
  trendDays?: Array<{
    day_index: number;
    day_label: string;
    sleep_drift: number;
    sentiment: number;
    withdrawal: number;
    deadline_pressure: number;
    daily_points: number;
    sustained_score: number;
    is_missing: boolean;
  }>;
}

export type WelfareRecordStatus =
  | 'Pending Review'
  | 'Acknowledged'
  | 'Outreach Initiated'
  | 'Resolved';

export interface WelfareAlertRecord {
  id: string;
  referenceCode: string;
  studentName: string;
  program: string;
  minimalMessage: string;
  durationSummary: string;
  status: WelfareRecordStatus;
  assignedPersonnel: string;
  detectedAt: string;
}

export interface AdminManagedUser {
  id: string;
  name: string;
  email: string;
  role: 'Student' | 'Counsellor' | 'Welfare Admin' | 'Super Admin';
  department: string;
  status: 'Active' | 'Paused';
}

export interface AdminManagedResource {
  id: string;
  title: string;
  category: 'Campus' | 'Clinical' | 'Financial' | 'Emergency';
  contact: string;
  availability: string;
  status: 'Published' | 'Draft';
}

export type NotificationAudience = 'student' | 'counsellor' | 'welfare_admin' | 'super_admin';

export interface SimulatedNotification {
  id: string;
  type:
    | 'referral_received'
    | 'appointment_scheduled'
    | 'tier3_alert_created'
    | 'welfare_acknowledged';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  audiences: NotificationAudience[];
}

export interface ProgressGoal {
  id: string;
  title: string;
  category: 'Sleep' | 'Study' | 'Wellbeing' | 'Connection';
  completed: boolean;
}

export interface RoutingRule {
  lane: LaneSlug;
  departmentName: string;
  leadStaff: string;
  slaTarget: string;
  active: boolean;
}

export interface PrototypeAppointment {
  id: string;
  lane: LaneSlug;
  laneLabel: string;
  staffName: string;
  slotLabel: string;
  status: 'Confirmed' | 'Pending' | 'Completed';
  notes?: string;
}

export interface StudentPrototypeData {
  onboardingCompleted: boolean;
  noSupportCircleSelected: boolean;
  supportCircle: SupportContact[];
  todayMood: MoodLevel;
  moodHistory: MoodEntry[];
  goals: ProgressGoal[];
  calmMinutesCompleted: number;
  toolkitSessionsCount: number;
  savedResourceIds: string[];
  appointments: PrototypeAppointment[];
  settings: {
    defaultExpiryDays: number;
    enableLocalLlm: boolean;
    discreetMode: boolean;
    dailyReminderEnabled: boolean;
  };
  routingRules: RoutingRule[];
}
