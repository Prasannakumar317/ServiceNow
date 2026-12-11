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
