import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Inbox,
  Lock,
  LogOut,
  RefreshCw,
  ShieldOff,
} from 'lucide-react';
import { SignalChart } from '../components/SignalChart';
import { StatusBadge } from '../components/StatusBadge';
import {
  ApiError,
  confirmStaffSlot,
  fetchStaffCaseDetail,
  fetchStaffCases,
  updateStaffCaseStatus,
} from '../lib/api';
import type {
  SessionInfo,
  StaffCaseDetail,
  StaffCaseSummary,
  WelfareAlert,
  WelfareAlertStatus,
} from '../types';

interface StaffQueuePageProps {
  session: SessionInfo;
  welfareAlert?: WelfareAlert | null;
  onUpdateWelfareAlertStatus?: (status: WelfareAlertStatus) => void;
  onLogout?: () => void;
}

export function StaffQueuePage({
  session,
  welfareAlert = null,
  onUpdateWelfareAlertStatus,
  onLogout,
}: StaffQueuePageProps) {
  const [cases, setCases] = useState<StaffCaseSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | 'New' | 'Contact scheduled' | 'Closed'>('All');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<StaffCaseDetail | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [accessEndedNotice, setAccessEndedNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);

  const loadQueue = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingQueue(true);
      try {
        const list = await fetchStaffCases();
        setCases(list);

        if (selectedCaseId && !list.some((c) => c.case_id === selectedCaseId)) {
          // Selected case disappeared (revoked or expired) -> clear open detail and show generic notice
          setSelectedCaseId(null);
          setSelectedDetail(null);
          setAccessEndedNotice('Access ended or no longer available.');
        }
      } catch (err) {
        if (!silent) {
          setActionError(err instanceof Error ? err.message : 'Unable to load queue.');
        }
      } finally {
        if (!silent) setLoadingQueue(false);
      }
    },
    [selectedCaseId]
  );

  const openCase = useCallback(async (caseId: string) => {
    setSelectedCaseId(caseId);
    setLoadingDetail(true);
    setAccessEndedNotice(null);
    setActionError(null);
    try {
      const detail = await fetchStaffCaseDetail(caseId);
      setSelectedDetail(detail);
      setSelectedSlotId(
        detail.suggested_slot?.id ?? detail.available_slots[0]?.id ?? ''
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setSelectedDetail(null);
        setSelectedCaseId(null);
        setAccessEndedNotice('Access ended or no longer available.');
        loadQueue(true);
      } else {
        setActionError(err instanceof Error ? err.message : 'Unable to load case.');
      }
    } finally {
      setLoadingDetail(false);
    }
  }, [loadQueue]);

  // Initial load & persona change reset
  useEffect(() => {
    setSelectedCaseId(null);
    setSelectedDetail(null);
    setAccessEndedNotice(null);
    setActionError(null);
    loadQueue(false);
  }, [session.user_id, session.lane]);

  // Poll queue + open case softly every 2.5s so revocation in another browser session clears open view
  useEffect(() => {
    const interval = window.setInterval(() => {
      loadQueue(true);
    }, 2500);
    return () => window.clearInterval(interval);
  }, [loadQueue]);

  const handleConfirmSlot = async () => {
    if (!selectedDetail || !selectedSlotId) return;
    setActionError(null);
    try {
      const updated = await confirmStaffSlot(selectedDetail.case_id, selectedSlotId);
      setSelectedDetail(updated);
      setAnnouncement(
        `Slot confirmed for ${updated.reference_code}: ${updated.scheduled_slot_label}.`
      );
      loadQueue(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setSelectedDetail(null);
        setSelectedCaseId(null);
        setAccessEndedNotice('Access ended or no longer available.');
        loadQueue(true);
      } else {
        setActionError(err instanceof Error ? err.message : 'Failed to confirm slot.');
      }
    }
  };

  const handleUpdateStatus = async (nextStatus: 'New' | 'Contact scheduled' | 'Closed') => {
    if (!selectedDetail) return;
    setActionError(null);
    try {
      const updated = await updateStaffCaseStatus(selectedDetail.case_id, nextStatus);
      setSelectedDetail(updated);
      setAnnouncement(`Case ${updated.reference_code} moved to ${updated.status}.`);
      loadQueue(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setSelectedDetail(null);
        setSelectedCaseId(null);
        setAccessEndedNotice('Access ended or no longer available.');
        loadQueue(true);
      } else {
        setActionError(err instanceof Error ? err.message : 'Failed to update case status.');
      }
    }
  };

  return (
    <div className="font-ui min-h-screen bg-white text-[#303344]">
      {/* Staff Portal Header */}
      <header className="border-b border-[#EAE7F2] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#EBE6F8] px-3 py-1 text-xs font-semibold text-[#7663A8]">
                {session.lane_label} Queue
              </span>
              <span className="text-xs text-[#5C6073]">ServiceNow-style local case lane</span>
            </div>
            <h1 className="mt-1 text-xl font-bold text-[#303344]">
              {session.lane_label} — Consented Case Queue
            </h1>
            <p className="text-xs text-[#5C6073]">Staff session: {session.display_name}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                loadQueue(false);
                if (selectedCaseId) openCase(selectedCaseId);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-4 py-2 text-sm font-medium text-[#303344] hover:bg-[#EBE6F8]"
            >
              <RefreshCw className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
              <span>Refresh queue</span>
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-4 py-2 text-sm font-semibold text-[#303344] hover:bg-[#EBE6F8]"
              >
                <LogOut className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
                <span>Switch Role</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6">
        {/* Tier 3 Confidential Welfare Alert Notification (Welfare Admin / Advising Lane) */}
        {welfareAlert && session.lane === 'academic_advising' && (
          <section
            aria-label="Confidential Tier 3 Welfare Alert"
            className="mb-5 rounded-2xl border border-[#A34B69]/40 bg-[#FBEFF3] p-5 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[#A34B69]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#303344]">
                  Confidential Welfare Alert — {welfareAlert.referenceCode} ({welfareAlert.studentName})
                </h2>
              </div>
              <span className="rounded-full border border-[#A34B69]/35 bg-white px-3 py-1 text-xs font-bold text-[#A34B69]">
                Status: {welfareAlert.status}
              </span>
            </div>

            <p className="text-sm text-[#303344]">{welfareAlert.minimalMessage}</p>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/90 px-3.5 py-2.5 text-xs text-[#5C6073]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#4E745E]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Private AI companion conversations are strictly hidden and excluded from this alert.
              </span>

              {onUpdateWelfareAlertStatus && (
                <div className="flex flex-wrap gap-2">
                  {(['Pending Review', 'Reviewing', 'Outreach Initiated'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateWelfareAlertStatus(st)}
                      aria-pressed={welfareAlert.status === st}
                      className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        welfareAlert.status === st
                          ? 'border-[#A34B69] bg-[#A34B69] text-white'
                          : 'border-[#EAE7F2] bg-white text-[#303344] hover:bg-[#EBE6F8]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {accessEndedNotice && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-2xl border border-[#A34B69]/40 bg-[#FBEFF3] p-4 text-sm font-medium text-[#303344]"
          >
            <ShieldOff className="h-4 w-4 text-[#A34B69]" aria-hidden="true" />
            <span>{accessEndedNotice}</span>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-12">
          {/* Left Column: Case Queue (hidden on phone when a case is open) */}
          <section
            aria-label="Authorized cases"
            className={`md:col-span-5 ${selectedCaseId ? 'hidden md:block' : 'block'}`}
          >
            <div className="rounded-2xl border border-[#EAE7F2] bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wide text-[#5C6073]">
                  Authorized Queue ({cases.length})
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7663A8]">
                  <span className="h-2 w-2 rounded-full bg-[#7663A8]" aria-hidden="true" />
                  Live consent sync
                </span>
              </div>

              <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter queue by status">
                {(['All', 'New', 'Contact scheduled', 'Closed'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setStatusFilter(filter)}
                    aria-pressed={statusFilter === filter}
                    className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium ${
                      statusFilter === filter
                        ? 'border-[#7663A8] bg-[#EBE6F8] font-semibold text-[#7663A8]'
                        : 'border-[#EAE7F2] bg-white text-[#5C6073] hover:bg-[#EBE6F8]/50'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {loadingQueue && cases.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#5C6073]">Loading queue…</p>
              ) : cases.filter((c) => statusFilter === 'All' || c.status === statusFilter).length === 0 ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <Inbox className="h-8 w-8 text-[#5C6073]/60" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-[#303344]">
                    {cases.length === 0 ? 'No active consented cases' : `No "${statusFilter}" cases`}
                  </p>
                  <p className="mt-1 text-xs text-[#5C6073]">
                    Only cases with active student consent for {session.lane_label} appear here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {cases
                    .filter((c) => statusFilter === 'All' || c.status === statusFilter)
                    .map((item) => {
                    const isSelected = selectedCaseId === item.case_id;
                    return (
                      <li key={item.case_id}>
                        <button
                          type="button"
                          onClick={() => openCase(item.case_id)}
                          aria-current={isSelected ? 'true' : undefined}
                          className={`min-h-[44px] w-full rounded-xl border p-3.5 text-left transition-colors ${
                            isSelected
                              ? 'border-[#7663A8] bg-[#EBE6F8]'
                              : 'border-[#EAE7F2] bg-white hover:bg-[#EBE6F8]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#303344]">
                              {item.reference_code} — {item.student_display_name}
                            </span>
                            <StatusBadge status={item.status} />
                          </div>
                          <p className="mt-1 text-xs text-[#5C6073]">
                            Consent until {new Date(item.consent_expires_at).toLocaleString()}
                          </p>
                          {item.scheduled_slot_label && (
                            <p className="mt-1 text-xs font-medium text-[#7663A8]">
                              Slot: {item.scheduled_slot_label}
                            </p>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          {/* Right Column: Selected Case Detail (full screen on phone with Back to queue) */}
          <section
            aria-label="Selected case detail"
            className={`md:col-span-7 ${selectedCaseId ? 'block' : 'hidden md:block'}`}
          >
            {selectedCaseId && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCaseId(null);
                  setSelectedDetail(null);
                }}
                className="mb-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-sm font-medium text-[#303344] md:hidden"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to queue</span>
              </button>
            )}

            {loadingDetail ? (
              <div className="rounded-2xl border border-[#EAE7F2] bg-white p-8 text-center text-sm text-[#5C6073]">
                Loading consented fields…
              </div>
            ) : !selectedDetail ? (
              <div className="rounded-2xl border border-[#EAE7F2] bg-white p-8 text-center text-sm text-[#5C6073]">
                Select a case from the queue to inspect approved fields and confirm a first-contact
                slot.
              </div>
            ) : (
              <div className="space-y-4 rounded-2xl border border-[#EAE7F2] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAE7F2] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-[#303344]">
                        {selectedDetail.reference_code} — {selectedDetail.student_display_name}
                      </h2>
                      <StatusBadge status={selectedDetail.status} />
                    </div>
                    <p className="mt-1 text-xs text-[#5C6073]">
                      {selectedDetail.lane_label} · Consent expires{' '}
                      {new Date(selectedDetail.consent_expires_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                {actionError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#A34B69] bg-[#FBEFF3] p-3 text-sm text-[#303344]"
                  >
                    {actionError}
                  </div>
                )}

                {/* Approved Content Fields (strictly allowlisted; omitted if not granted) */}
                <div className="space-y-3">
                  {selectedDetail.context !== undefined && (
                    <div className="rounded-xl border border-[#EAE7F2] bg-white p-3.5">
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                        Context
                      </div>
                      <p className="mt-1 text-sm text-[#303344]">{selectedDetail.context}</p>
                    </div>
                  )}

                  {selectedDetail.key_stressors !== undefined && (
                    <div className="rounded-xl border border-[#EAE7F2] bg-white p-3.5">
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                        Key stressors
                      </div>
                      <p className="mt-1 text-sm text-[#303344]">{selectedDetail.key_stressors}</p>
                    </div>
                  )}

                  {selectedDetail.requested_support !== undefined && (
                    <div className="rounded-xl border border-[#EAE7F2] bg-white p-3.5">
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                        Requested support
                      </div>
                      <p className="mt-1 text-sm text-[#303344]">
                        {selectedDetail.requested_support}
                      </p>
                    </div>
                  )}
                </div>

                {/* Suggested Appointment & Confirm Slot IMMEDIATELY below the request */}
                <section
                  aria-label="First-contact appointment"
                  className="rounded-xl border border-[#EAE7F2] bg-[#EBE6F8] p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-[#303344]">
                    <CalendarCheck className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
                    <span>First-contact appointment</span>
                  </div>

                  {selectedDetail.scheduled_slot_label ? (
                    <p className="text-sm font-medium text-[#303344]">
                      Confirmed: <strong>{selectedDetail.scheduled_slot_label}</strong>
                    </p>
                  ) : selectedDetail.available_slots.length > 0 ? (
                    <div className="space-y-2.5">
                      <label
                        htmlFor="staff-slot-select"
                        className="block text-xs font-medium text-[#5C6073]"
                      >
                        Suggested availability
                      </label>
                      <select
                        id="staff-slot-select"
                        value={selectedSlotId}
                        onChange={(e) => setSelectedSlotId(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-[#EAE7F2] bg-white px-3 py-2 text-sm text-[#303344]"
                      >
                        {selectedDetail.available_slots.map((slot) => (
                          <option key={slot.id} value={slot.id}>
                            {slot.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleConfirmSlot}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#655296]"
                      >
                        <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Confirm slot</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-[#5C6073]">
                      No unbooked first-contact slots currently remaining in this lane.
                    </p>
                  )}
                </section>

                {/* Seven-day trend panel: ONLY rendered when permitted (omitted completely otherwise) */}
                {selectedDetail.trend !== undefined && (
                  <section className="rounded-xl border border-[#EAE7F2] bg-white p-4">
                    <SignalChart
                      visibleDays={selectedDetail.trend}
                      title="Seven-day signal trend (consented)"
                    />
                  </section>
                )}

                {/* Workflow Status Progression */}
                <section
                  aria-label="Workflow status controls"
                  className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE7F2] pt-4"
                >
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                    Workflow status: {selectedDetail.status}
                  </span>
                  {selectedDetail.status !== 'Closed' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus('Closed')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-4 py-2 text-sm font-semibold text-[#303344] hover:bg-[#EBE6F8]"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
                      <span>Mark case Closed</span>
                    </button>
                  )}
                </section>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
