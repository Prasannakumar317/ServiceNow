import type {
  CrisisPlan,
  DemoPersona,
  LaneGrantInput,
  PreviewProjection,
  SessionInfo,
  StaffCaseDetail,
  StaffCaseSummary,
  TimelineResponse,
  TrustReceipt,
  UrgentHelpOverview,
} from '../types';

const SESSION_TOKEN_KEY = 'pulsebridge_tab_session_token';

export function getStoredToken(): string | null {
  return window.sessionStorage.getItem(SESSION_TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string
): Promise<T> {
  const token = tokenOverride ?? getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err && typeof err.detail === 'string') {
        detail = err.detail;
      }
    } catch {
      // ignore non-json
    }
    throw new ApiError(res.status, detail);
  }

  return (await res.json()) as T;
}

export async function switchDemoPersona(personaKey: string): Promise<SessionInfo> {
  const session = await apiFetch<SessionInfo>(
    '/api/auth/demo-switch',
    {
      method: 'POST',
      body: JSON.stringify({ persona_key: personaKey }),
    },
    ''
  );
  setStoredToken(session.token);
  return session;
}

export async function fetchActiveSession(): Promise<SessionInfo> {
  return apiFetch<SessionInfo>('/api/auth/session');
}

export async function fetchDemoPersonas(): Promise<DemoPersona[]> {
  return apiFetch<DemoPersona[]>('/api/demo/personas', {}, '');
}

export async function resetDemoState(): Promise<{ reset: boolean; message: string }> {
  return apiFetch<{ reset: boolean; message: string }>('/api/demo/reset', {
    method: 'POST',
  });
}

// Student APIs (NEVER transmit raw reflection chat text)
export async function fetchStudentTimeline(day: number): Promise<TimelineResponse> {
  return apiFetch<TimelineResponse>(`/api/student/timeline?day=${day}`);
}

export interface SharePayloadInput {
  context: string;
  key_stressors: string;
  requested_support: string;
  selected_concerns: string[];
  expires_at: string;
  grants: LaneGrantInput[];
  idempotency_key?: string;
}

export async function previewCareCard(
  payload: SharePayloadInput
): Promise<PreviewProjection[]> {
  return apiFetch<PreviewProjection[]>('/api/student/care-cards/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function approveAndShareCareCard(
  payload: SharePayloadInput
): Promise<{
  care_card_id: string;
  passport_id: string;
  expires_at: string;
  cases: StaffCaseSummary[];
  idempotent_replay: boolean;
}> {
  return apiFetch('/api/student/care-cards/approve-and-share', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMyTrustReceipts(): Promise<TrustReceipt[]> {
  return apiFetch<TrustReceipt[]>('/api/student/receipts');
}

export async function revokeTrustReceipt(passportId: string): Promise<TrustReceipt> {
  return apiFetch<TrustReceipt>(`/api/student/receipts/${passportId}/revoke`, {
    method: 'POST',
  });
}

export async function fetchUrgentHelpOverview(): Promise<UrgentHelpOverview> {
  return apiFetch<UrgentHelpOverview>('/api/student/urgent-help');
}

export async function saveCrisisPlan(input: {
  enabled: boolean;
  authorized_action: string;
  authorized_recipient: string;
  notes: string;
}): Promise<CrisisPlan> {
  return apiFetch<CrisisPlan>('/api/student/crisis-plan', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function clearCrisisPlan(): Promise<{ cleared: boolean }> {
  return apiFetch<{ cleared: boolean }>('/api/student/crisis-plan', {
    method: 'DELETE',
  });
}

export async function simulateCrisisPlan(): Promise<{
  simulated: boolean;
  authorized_action: string;
  authorized_recipient: string;
  message: string;
  timestamp: string;
}> {
  return apiFetch('/api/student/urgent-help/simulate-plan', {
    method: 'POST',
  });
}

// Staff APIs
export async function fetchStaffCases(): Promise<StaffCaseSummary[]> {
  return apiFetch<StaffCaseSummary[]>('/api/staff/cases');
}

export async function fetchStaffCaseDetail(caseId: string): Promise<StaffCaseDetail> {
  return apiFetch<StaffCaseDetail>(`/api/staff/cases/${caseId}`);
}

export async function confirmStaffSlot(
  caseId: string,
  slotId: string
): Promise<StaffCaseDetail> {
  return apiFetch<StaffCaseDetail>(`/api/staff/cases/${caseId}/confirm-slot`, {
    method: 'POST',
    body: JSON.stringify({ slot_id: slotId }),
  });
}

export async function updateStaffCaseStatus(
  caseId: string,
  status: 'New' | 'Contact scheduled' | 'Closed'
): Promise<StaffCaseDetail> {
  return apiFetch<StaffCaseDetail>(`/api/staff/cases/${caseId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}


