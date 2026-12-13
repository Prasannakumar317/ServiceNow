import type {
  CrisisPlan,
  DemoPersona,
  LaneGrantInput,
  LaneSlug,
  PreviewProjection,
  SessionInfo,
  StaffCaseDetail,
  StaffCaseSummary,
  TimelineResponse,
  TrustReceipt,
  UrgentHelpOverview,
} from '../types';
import {
  MOCK_PERSONAS,
  mockApproveCareCard,
  mockClearCrisisPlan,
  mockConfirmStaffSlot,
  mockGetStaffCaseDetail,
  mockListReceipts,
  mockListStaffCases,
  mockPreviewCareCard,
  mockRevokeReceipt,
  mockSaveCrisisPlan,
  mockSessionForPersona,
  mockSimulateCrisisPlan,
  mockTimeline,
  mockUpdateStaffStatus,
  mockUrgentHelpOverview,
} from './prototypeStore';

const SESSION_TOKEN_KEY = 'pulsebridge_tab_session_token';
let useLocalFallback = false;
let currentMockSession: SessionInfo | null = null;

export function getStoredToken(): string | null {
  return window.sessionStorage.getItem(SESSION_TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
}

export function isOfflinePrototypeMode(): boolean {
  return useLocalFallback;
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

  let res: Response;
  try {
    res = await fetch(path, {
      ...options,
      headers,
    });
  } catch (err) {
    useLocalFallback = true;
    throw err;
  }

  // Vite proxy returns 500/502/504 with non-JSON body if FastAPI server isn't running
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok && res.status >= 500 && !contentType.includes('application/json')) {
    useLocalFallback = true;
    throw new ApiError(res.status, 'Backend unavailable; switching to local prototype mode.');
  }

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

  useLocalFallback = false;
  return (await res.json()) as T;
}

async function withFallback<T>(remoteCall: () => Promise<T>, fallbackCall: () => T): Promise<T> {
  if (useLocalFallback) {
    return fallbackCall();
  }
  try {
    return await remoteCall();
  } catch (err) {
    if (useLocalFallback || !(err instanceof ApiError)) {
      useLocalFallback = true;
      return fallbackCall();
    }
    throw err;
  }
}

export async function switchDemoPersona(personaKey: string): Promise<SessionInfo> {
  const session = await withFallback(
    () =>
      apiFetch<SessionInfo>(
        '/api/auth/demo-switch',
        {
          method: 'POST',
          body: JSON.stringify({ persona_key: personaKey }),
        },
        ''
      ),
    () => mockSessionForPersona(personaKey)
  );
  currentMockSession = session;
  setStoredToken(session.token);
  return session;
}

export async function fetchActiveSession(): Promise<SessionInfo> {
  const token = getStoredToken();
  return withFallback(
    () => apiFetch<SessionInfo>('/api/auth/session'),
    () => {
      if (currentMockSession) return currentMockSession;
      if (token?.startsWith('mock-token-')) {
        return mockSessionForPersona(token.replace('mock-token-', ''));
      }
      throw new ApiError(401, 'No active session.');
    }
  );
}

export async function fetchDemoPersonas(): Promise<DemoPersona[]> {
  return withFallback(
    () => apiFetch<DemoPersona[]>('/api/demo/personas', {}, ''),
    () => MOCK_PERSONAS
  );
}

export async function resetDemoState(): Promise<{ reset: boolean; message: string }> {
  return withFallback(
    () =>
      apiFetch<{ reset: boolean; message: string }>('/api/demo/reset', {
        method: 'POST',
      }),
    () => ({ reset: true, message: 'Local prototype state reset.' })
  );
}

// Student APIs (NEVER transmit raw reflection chat text)
export async function fetchStudentTimeline(day: number): Promise<TimelineResponse> {
  return withFallback(
    () => apiFetch<TimelineResponse>(`/api/student/timeline?day=${day}`),
    () => mockTimeline(day, currentMockSession)
  );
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
  return withFallback(
    () =>
      apiFetch<PreviewProjection[]>('/api/student/care-cards/preview', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => mockPreviewCareCard(payload)
  );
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
  return withFallback(
    () =>
      apiFetch('/api/student/care-cards/approve-and-share', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => mockApproveCareCard(payload)
  );
}

export async function fetchMyTrustReceipts(): Promise<TrustReceipt[]> {
  return withFallback(
    () => apiFetch<TrustReceipt[]>('/api/student/receipts'),
    () => mockListReceipts()
  );
}

export async function revokeTrustReceipt(passportId: string): Promise<TrustReceipt> {
  return withFallback(
    () =>
      apiFetch<TrustReceipt>(`/api/student/receipts/${passportId}/revoke`, {
        method: 'POST',
      }),
    () => mockRevokeReceipt(passportId)
  );
}

export async function fetchUrgentHelpOverview(): Promise<UrgentHelpOverview> {
  return withFallback(
    () => apiFetch<UrgentHelpOverview>('/api/student/urgent-help'),
    () => mockUrgentHelpOverview()
  );
}

export async function saveCrisisPlan(input: {
  enabled: boolean;
  authorized_action: string;
  authorized_recipient: string;
  notes: string;
}): Promise<CrisisPlan> {
  return withFallback(
    () =>
      apiFetch<CrisisPlan>('/api/student/crisis-plan', {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    () => mockSaveCrisisPlan(input)
  );
}

export async function clearCrisisPlan(): Promise<{ cleared: boolean }> {
  return withFallback(
    () =>
      apiFetch<{ cleared: boolean }>('/api/student/crisis-plan', {
        method: 'DELETE',
      }),
    () => {
      mockClearCrisisPlan();
      return { cleared: true };
    }
  );
}

export async function simulateCrisisPlan(): Promise<{
  simulated: boolean;
  authorized_action: string;
  authorized_recipient: string;
  message: string;
  timestamp: string;
}> {
  return withFallback(
    () =>
      apiFetch('/api/student/urgent-help/simulate-plan', {
        method: 'POST',
      }),
    () => mockSimulateCrisisPlan()
  );
}

// Staff APIs
export async function fetchStaffCases(laneHint?: LaneSlug | null): Promise<StaffCaseSummary[]> {
  return withFallback(
    () => apiFetch<StaffCaseSummary[]>('/api/staff/cases'),
    () => mockListStaffCases(laneHint ?? currentMockSession?.lane ?? null)
  );
}

export async function fetchStaffCaseDetail(caseId: string): Promise<StaffCaseDetail> {
  return withFallback(
    () => apiFetch<StaffCaseDetail>(`/api/staff/cases/${caseId}`),
    () => {
      const detail = mockGetStaffCaseDetail(caseId);
      if (!detail) {
        throw new ApiError(403, 'Access ended or no longer available.');
      }
      return detail;
    }
  );
}

export async function confirmStaffSlot(
  caseId: string,
  slotId: string
): Promise<StaffCaseDetail> {
  return withFallback(
    () =>
      apiFetch<StaffCaseDetail>(`/api/staff/cases/${caseId}/confirm-slot`, {
        method: 'POST',
        body: JSON.stringify({ slot_id: slotId }),
      }),
    () => {
      const detail = mockConfirmStaffSlot(caseId, slotId);
      if (!detail) throw new ApiError(404, 'Case or slot not found.');
      return detail;
    }
  );
}

export async function updateStaffCaseStatus(
  caseId: string,
  status: 'New' | 'Contact scheduled' | 'Closed'
): Promise<StaffCaseDetail> {
  return withFallback(
    () =>
      apiFetch<StaffCaseDetail>(`/api/staff/cases/${caseId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    () => {
      const detail = mockUpdateStaffStatus(caseId, status);
      if (!detail) throw new ApiError(404, 'Case not found.');
      return detail;
    }
  );
}
