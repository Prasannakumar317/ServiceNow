import { useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Lock,
  LogOut,
  NotebookPen,
  Plus,
  UserCheck,
} from 'lucide-react';
import { NotificationCenter } from '../components/NotificationCenter';
import { PulseBridgeLogo } from '../components/PulseBridgeLogo';
import { SignalChart } from '../components/SignalChart';
import type {
  CounsellorCaseStage,
  CounsellorReferralCase,
  SessionInfo,
  SimulatedNotification,
} from '../types';

const COUNSELLOR_SLOTS = [
  'Tomorrow, 11:15 AM - 11:45 AM (Wellness Intake / Video)',
  'Tomorrow, 3:30 PM - 4:00 PM (Student Care Suite 102)',
  'Dec 14, 10:00 AM - 10:30 AM (Video Check-In)',
  'Dec 14, 2:30 PM - 3:00 PM (Student Care Suite 102)',
];

interface CounsellorDashboardPageProps {
  session: SessionInfo;
  cases: CounsellorReferralCase[];
  notifications: SimulatedNotification[];
  onAcceptReferral: (caseId: string) => void;
  onUpdateStage: (caseId: string, stage: CounsellorCaseStage) => void;
  onScheduleAppointment: (caseId: string, slotLabel: string) => void;
  onAddPrivateNote: (caseId: string, note: string) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onClearNotifications: () => void;
  onSimulateNotification: (type: SimulatedNotification['type']) => void;
  onLogout: () => void;
}

function stageBadgeTone(stage: CounsellorCaseStage): string {
  switch (stage) {
    case 'New Referral':
      return 'bg-[#FBEFF3] text-[#A34B69] border-[#EBCBD9]';
    case 'Pending':
      return 'bg-[#FFF9E6] text-[#7D6628] border-[#EDE1BA]';
    case 'Active':
      return 'bg-[#EBE6F8] text-[#655296] border-[#D8CCF5]';
    case 'Resolved':
      return 'bg-[#EAF2EB] text-[#4E745E] border-[#D4E6D7]';
  }
}

export function CounsellorDashboardPage({
  session,
  cases,
  notifications,
  onAcceptReferral,
  onUpdateStage,
  onScheduleAppointment,
  onAddPrivateNote,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onClearNotifications,
  onSimulateNotification,
  onLogout,
}: CounsellorDashboardPageProps) {
  const [filterStage, setFilterStage] = useState<'All' | CounsellorCaseStage>('All');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(cases[0]?.id ?? '');
  const [slotChoice, setSlotChoice] = useState<string>(COUNSELLOR_SLOTS[0]);
  const [noteInput, setNoteInput] = useState('');
  const [showTrajectory, setShowTrajectory] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const selectedCase = cases.find((c) => c.id === selectedCaseId) ?? cases[0] ?? null;
  const filteredCases = cases.filter((c) => filterStage === 'All' || c.stage === filterStage);

  const newCount = cases.filter((c) => c.stage === 'New Referral').length;
  const pendingCount = cases.filter((c) => c.stage === 'Pending').length;
  const activeCount = cases.filter((c) => c.stage === 'Active').length;
  const resolvedCount = cases.filter((c) => c.stage === 'Resolved').length;
  const upcomingAppointments = cases.filter(
    (c) => c.appointmentSlot && c.stage !== 'Resolved'
  );

  const notifyBanner = (msg: string) => {
    setBanner(msg);
    window.setTimeout(() => setBanner(null), 3500);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !noteInput.trim()) return;
    onAddPrivateNote(selectedCase.id, noteInput.trim());
    setNoteInput('');
    notifyBanner(`Private note saved to ${selectedCase.referenceCode}.`);
  };

  return (
    <div
      className="min-h-screen text-[#303344]"
      style={{
        backgroundImage: [
          'radial-gradient(circle at 10% 8%, rgba(235, 230, 248, 0.55) 0%, rgba(235, 230, 248, 0) 38%)',
          'radial-gradient(circle at 90% 12%, rgba(255, 249, 230, 0.75) 0%, rgba(255, 249, 230, 0) 40%)',
        ].join(', '),
        backgroundColor: '#FFFFFF',
      }}
    >
      {/* Airy Editorial Header */}
      <header className="sticky top-0 z-20 border-b border-[#EAE7F2] bg-[#FFFFFF]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3.5">
            <PulseBridgeLogo size="sm" />
            <div className="hidden sm:flex items-center gap-2.5 border-l border-[#EAE7F2] pl-3.5">
              <span className="rounded-full bg-[#EBE6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#655296]">
                Counsellor
              </span>
              <span className="text-sm font-medium text-[#303344]">{session.display_name}</span>
              <span className="text-xs text-[#7D8094]">· Consented Care Cards Only</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationCenter
              audience="counsellor"
              notifications={notifications}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
              onClearAll={onClearNotifications}
              onSimulateEvent={onSimulateNotification}
            />
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-4 text-xs font-medium text-[#5C6073] transition hover:bg-[#EBE6F8]/60 hover:text-[#303344]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
              <span>Switch Role</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl animate-pb-in space-y-7 px-5 py-8 pb-20 sm:px-8">
        {banner && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-full border border-[#D4E6D7] bg-[#EAF2EB] px-4 py-2 text-xs font-medium text-[#4E745E]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{banner}</span>
          </div>
        )}

        {/* Calm Editorial Title & Unified Summary Bar */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="font-editorial text-3xl sm:text-[36px] font-medium leading-tight text-[#303344]">
              Campus Counseling Queue
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6073]">
              Review student-approved Care Cards, schedule sessions, and keep private notes.
            </p>
          </div>

          {/* Single Clean Summary Strip instead of 5 heavy boxes */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF]/90 px-4 py-2.5 shadow-2xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEFF3] px-3 py-1 text-xs font-semibold text-[#A34B69]">
              {newCount} New
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF9E6] border border-[#EDE1BA] px-3 py-1 text-xs font-semibold text-[#7D6628]">
              {pendingCount} Pending
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBE6F8] px-3 py-1 text-xs font-semibold text-[#655296]">
              {activeCount} Active
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2EB] px-3 py-1 text-xs font-semibold text-[#4E745E]">
              {resolvedCount} Resolved
            </span>
            {upcomingAppointments[0] && (
              <button
                type="button"
                onClick={() => setSelectedCaseId(upcomingAppointments[0].id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-3 py-1 text-xs font-medium text-[#5C6073] hover:border-[#7663A8] hover:text-[#303344]"
              >
                <CalendarCheck className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
                <span>
                  Next: {upcomingAppointments[0].studentName} ·{' '}
                  {upcomingAppointments[0].appointmentSlot?.split('(')[0].trim()}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Breathable Two-Column Workspace */}
        <div className="grid gap-7 lg:grid-cols-12 items-start">
          {/* Left Queue (4 cols) */}
          <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-5 shadow-[0_14px_38px_-26px_rgba(48,51,68,0.14)] lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[#303344]">
                Referrals ({filteredCases.length})
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['All', 'New Referral', 'Pending', 'Active', 'Resolved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStage(st)}
                  aria-pressed={filterStage === st}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    filterStage === st
                      ? 'border-[#7663A8] bg-[#EBE6F8] text-[#655296] font-semibold'
                      : 'border-[#EAE7F2] bg-[#FAF9FC] text-[#5C6073] hover:text-[#303344]'
                  }`}
                >
                  {st === 'New Referral' ? 'New' : st}
                </button>
              ))}
            </div>

            <ul className="space-y-2.5 max-h-[560px] overflow-y-auto pr-0.5">
              {filteredCases.map((item) => {
                const isSelected = selectedCase?.id === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedCaseId(item.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-[#7663A8] bg-[#EBE6F8]/55 shadow-2xs'
                          : 'border-[#EAE7F2] bg-[#FFFFFF] hover:bg-[#FAF9FC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#303344]">
                          {item.studentName}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${stageBadgeTone(item.stage)}`}
                        >
                          {item.stage}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5C6073]">
                        {item.referenceCode} · {item.yearMajor}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#7D8094]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {item.receivedAt}
                        </span>
                        <span className="font-medium text-[#7663A8]">{item.urgencyLabel}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Right Detail Panel (8 cols) */}
          <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-6 sm:p-8 shadow-[0_14px_38px_-26px_rgba(48,51,68,0.14)] lg:col-span-8">
            {!selectedCase ? (
              <p className="py-16 text-center text-sm text-[#5C6073]">
                Select a student referral on the left to review their Care Card.
              </p>
            ) : (
              <div className="space-y-6">
                {/* Student Header & Clean Actions */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAE7F2] pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-editorial text-2xl sm:text-[28px] font-medium text-[#303344]">
                        {selectedCase.studentName}
                      </h2>
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${stageBadgeTone(selectedCase.stage)}`}
                      >
                        {selectedCase.stage}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5C6073]">
                      {selectedCase.referenceCode} · {selectedCase.yearMajor} · Received{' '}
                      {selectedCase.receivedAt}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(selectedCase.stage === 'New Referral' || selectedCase.stage === 'Pending') && (
                      <button
                        type="button"
                        onClick={() => {
                          onAcceptReferral(selectedCase.id);
                          notifyBanner(`Accepted referral ${selectedCase.referenceCode} (now Active).`);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#7663A8] px-4 text-xs font-semibold text-white transition hover:bg-[#655296]"
                      >
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Accept Referral</span>
                      </button>
                    )}

                    {selectedCase.stage !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateStage(selectedCase.id, 'Resolved');
                          notifyBanner(`Case ${selectedCase.referenceCode} marked Resolved.`);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D4E6D7] bg-[#EAF2EB] px-4 text-xs font-semibold text-[#4E745E] transition hover:bg-[#DCE9DF]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Resolved</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Quiet Privacy Assurance */}
                <p className="inline-flex items-center gap-2 rounded-full bg-[#FAF9FC] border border-[#EAE7F2] px-4 py-1.5 text-xs text-[#5C6073]">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#7663A8]" aria-hidden="true" />
                  <span>
                    Approved Care Card summary only — raw AI companion chats remain private.
                  </span>
                </p>

                {/* Approved 4-Line Care Card */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7663A8]">
                    Student-Approved Care Card
                  </h3>
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9FC] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7D8094]">
                        Situation Summary
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#303344]">
                        {selectedCase.careCard.situationSummary}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9FC] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7D8094]">
                        Key Stressors
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#303344]">
                        {selectedCase.careCard.keyStressors}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9FC] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7D8094]">
                        Sleep &amp; Routine Pattern
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#303344]">
                        {selectedCase.careCard.routinePattern}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9FC] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7D8094]">
                        Requested Support
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#303344]">
                        {selectedCase.careCard.requestedSupport}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Collapsible Consented Trajectory (reduces clutter by default) */}
                {selectedCase.trendDays && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowTrajectory((v) => !v)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7663A8] hover:underline"
                    >
                      <span>{showTrajectory ? 'Hide' : 'View'} consented 7-day signal trend</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${showTrajectory ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {showTrajectory && (
                      <div className="mt-3 rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF] p-4">
                        <SignalChart
                          visibleDays={selectedCase.trendDays}
                          title="Consented Signal Trajectory"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Schedule Appointment & Case Stage */}
                <div className="grid gap-4 sm:grid-cols-2 border-t border-[#EAE7F2] pt-5">
                  <div className="rounded-2xl border border-[#EAE7F2] bg-[#EBE6F8]/35 p-4 space-y-2.5">
                    <label htmlFor="counsellor-slot" className="block text-xs font-semibold text-[#303344]">
                      Schedule Appointment
                    </label>
                    {selectedCase.appointmentSlot && (
                      <p className="text-xs font-medium text-[#4E745E]">
                        Booked: {selectedCase.appointmentSlot}
                      </p>
                    )}
                    <select
                      id="counsellor-slot"
                      value={slotChoice}
                      onChange={(e) => setSlotChoice(e.target.value)}
                      className="h-9 w-full rounded-xl border border-[#EAE7F2] bg-[#FFFFFF] px-3 text-xs text-[#303344]"
                    >
                      {COUNSELLOR_SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        onScheduleAppointment(selectedCase.id, slotChoice);
                        notifyBanner(`Appointment scheduled for ${selectedCase.studentName}.`);
                      }}
                      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#7663A8] px-4 text-xs font-semibold text-white transition hover:bg-[#655296]"
                    >
                      <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Confirm Slot</span>
                    </button>
                  </div>

                  <div className="rounded-2xl border border-[#EAE7F2] bg-[#FFF9E6]/60 p-4 space-y-2.5">
                    <label htmlFor="counsellor-stage" className="block text-xs font-semibold text-[#303344]">
                      Case Status
                    </label>
                    <select
                      id="counsellor-stage"
                      value={selectedCase.stage}
                      onChange={(e) => {
                        const next = e.target.value as CounsellorCaseStage;
                        onUpdateStage(selectedCase.id, next);
                        notifyBanner(`Updated ${selectedCase.referenceCode} status to ${next}.`);
                      }}
                      className="h-9 w-full rounded-xl border border-[#EAE7F2] bg-[#FFFFFF] px-3 text-xs font-medium text-[#303344]"
                    >
                      <option value="New Referral">New Referral</option>
                      <option value="Pending">Pending</option>
                      <option value="Active">Active</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                    <p className="text-[11.5px] leading-relaxed text-[#5C6073]">
                      Changes sync across the overview counters and student appointment view.
                    </p>
                  </div>
                </div>

                {/* Private Counsellor Notes */}
                <section className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9FC] p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#5C6073]">
                    <NotebookPen className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
                    <span>Private Session Notes (Never shared with student)</span>
                  </div>

                  {selectedCase.privateNotes.length > 0 && (
                    <ul className="space-y-1.5">
                      {selectedCase.privateNotes.map((n, idx) => (
                        <li
                          key={idx}
                          className="rounded-xl border border-[#EAE7F2] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#303344]"
                        >
                          {n}
                        </li>
                      ))}
                    </ul>
                  )}

                  <form onSubmit={handleAddNote} className="flex gap-2">
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add a brief private follow-up note…"
                      className="h-9 flex-1 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-4 text-xs text-[#303344] placeholder:text-[#8C8FA3] focus:border-[#7663A8] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-[#DFD8F2] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#655296] transition hover:bg-[#EBE6F8]/70"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Note</span>
                    </button>
                  </form>
                </section>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
