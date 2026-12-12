import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { NotificationCenter } from '../components/NotificationCenter';
import { PulseBridgeLogo } from '../components/PulseBridgeLogo';
import type {
  SessionInfo,
  SimulatedNotification,
  WelfareAlertRecord,
  WelfareRecordStatus,
} from '../types';

const SUPPORT_PERSONNEL = [
  'Unassigned',
  'Dr. Priya Nair (Counselling)',
  'Dr. Marcus Reid (Counselling)',
  'Jordan Alvarez (Welfare & Advising)',
  'Elena Brooks (Financial Aid)',
  'Samira Chen (Peer Support)',
];

interface WelfareAdminDashboardPageProps {
  session: SessionInfo;
  alerts: WelfareAlertRecord[];
  notifications: SimulatedNotification[];
  onAcknowledgeAlert: (id: string) => void;
  onAssignPersonnel: (id: string, person: string) => void;
  onUpdateAlertStatus: (id: string, status: WelfareRecordStatus) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onClearNotifications: () => void;
  onSimulateNotification: (type: SimulatedNotification['type']) => void;
  onLogout: () => void;
}

function statusPillTone(status: WelfareRecordStatus): string {
  switch (status) {
    case 'Pending Review':
      return 'border-[#EBCBD9] bg-[#FBEFF3] text-[#A34B69]';
    case 'Acknowledged':
      return 'border-[#EDE1BA] bg-[#FFF9E6] text-[#7D6628]';
    case 'Outreach Initiated':
      return 'border-[#D8CCF5] bg-[#EBE6F8] text-[#655296]';
    case 'Resolved':
      return 'border-[#D4E6D7] bg-[#EAF2EB] text-[#4E745E]';
  }
}

export function WelfareAdminDashboardPage({
  session,
  alerts,
  notifications,
  onAcknowledgeAlert,
  onAssignPersonnel,
  onUpdateAlertStatus,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onClearNotifications,
  onSimulateNotification,
  onLogout,
}: WelfareAdminDashboardPageProps) {
  const [filter, setFilter] = useState<'All' | WelfareRecordStatus>('All');
  const [selectedId, setSelectedId] = useState<string>(alerts[0]?.id ?? '');
  const [banner, setBanner] = useState<string | null>(null);

  const selectedAlert = alerts.find((a) => a.id === selectedId) ?? alerts[0] ?? null;
  const filteredAlerts = alerts.filter((a) => filter === 'All' || a.status === filter);

  const pendingCount = alerts.filter((a) => a.status === 'Pending Review').length;
  const acknowledgedCount = alerts.filter((a) => a.status === 'Acknowledged').length;
  const assignedCount = alerts.filter((a) => a.assignedPersonnel !== 'Unassigned').length;
  const resolvedCount = alerts.filter((a) => a.status === 'Resolved').length;

  const showNotice = (msg: string) => {
    setBanner(msg);
    window.setTimeout(() => setBanner(null), 3500);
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
              <span className="rounded-full bg-[#FFF9E6] border border-[#EDE1BA] px-2.5 py-0.5 text-[11px] font-semibold text-[#7D6628]">
                Welfare Admin
              </span>
              <span className="text-sm font-medium text-[#303344]">{session.display_name}</span>
              <span className="text-xs text-[#7D8094]">· Minimal Alerts · Zero Chat Transcripts</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationCenter
              audience="welfare_admin"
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

        {/* Calm Editorial Title & Single Summary Pill Strip */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="font-editorial text-3xl sm:text-[36px] font-medium leading-tight text-[#303344]">
              Student Welfare Triage
            </h1>
            <p className="mt-1.5 text-sm text-[#5C6073]">
              Review minimal Tier 3 outreach metadata and assign care leads—private chats stay
              hidden.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF]/90 px-4 py-2.5 shadow-2xs">
            <span className="inline-flex items-center rounded-full bg-[#FBEFF3] px-3 py-1 text-xs font-semibold text-[#A34B69]">
              {pendingCount} Pending
            </span>
            <span className="inline-flex items-center rounded-full bg-[#FFF9E6] border border-[#EDE1BA] px-3 py-1 text-xs font-semibold text-[#7D6628]">
              {acknowledgedCount} Acknowledged
            </span>
            <span className="inline-flex items-center rounded-full bg-[#EBE6F8] px-3 py-1 text-xs font-semibold text-[#655296]">
              {assignedCount} Assigned
            </span>
            <span className="inline-flex items-center rounded-full bg-[#EAF2EB] px-3 py-1 text-xs font-semibold text-[#4E745E]">
              {resolvedCount} Resolved
            </span>
          </div>
        </section>

        {/* Breathable Two-Column Workspace */}
        <div className="grid gap-7 lg:grid-cols-12 items-start">
          {/* Left Column: Alerts List (4 cols) */}
          <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-5 shadow-[0_14px_38px_-26px_rgba(48,51,68,0.14)] lg:col-span-4 space-y-4">
            <h2 className="font-editorial text-xl font-medium text-[#303344]">
              Tier 3 Alerts ({filteredAlerts.length})
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {(
                ['All', 'Pending Review', 'Acknowledged', 'Outreach Initiated', 'Resolved'] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilter(st)}
                  aria-pressed={filter === st}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    filter === st
                      ? 'border-[#7663A8] bg-[#EBE6F8] text-[#655296] font-semibold'
                      : 'border-[#EAE7F2] bg-[#FAF9FC] text-[#5C6073] hover:text-[#303344]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <ul className="space-y-2.5">
              {filteredAlerts.map((item) => {
                const isSelected = selectedAlert?.id === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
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
                          className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${statusPillTone(item.status)}`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#7D8094]">{item.referenceCode}</p>
                      <p className="mt-1.5 text-xs text-[#5C6073]">{item.durationSummary}</p>
                      <p className="mt-1 text-[11px] font-medium text-[#7663A8]">
                        Assigned: {item.assignedPersonnel}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Right Column: Minimal Alert Inspection & Actions (8 cols) */}
          <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-6 sm:p-8 shadow-[0_14px_38px_-26px_rgba(48,51,68,0.14)] lg:col-span-8">
            {!selectedAlert ? (
              <p className="py-16 text-center text-sm text-[#5C6073]">
                Select a welfare alert on the left to review and assign support personnel.
              </p>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAE7F2] pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <AlertTriangle className="h-5 w-5 text-[#A34B69]" aria-hidden="true" />
                      <h2 className="font-editorial text-2xl sm:text-[28px] font-medium text-[#303344]">
                        {selectedAlert.studentName}
                      </h2>
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${statusPillTone(selectedAlert.status)}`}
                      >
                        {selectedAlert.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5C6073]">
                      {selectedAlert.referenceCode} · {selectedAlert.program} · Flagged{' '}
                      {selectedAlert.detectedAt}
                    </p>
                  </div>

                  {selectedAlert.status === 'Pending Review' && (
                    <button
                      type="button"
                      onClick={() => {
                        onAcknowledgeAlert(selectedAlert.id);
                        showNotice(`Acknowledged alert ${selectedAlert.referenceCode}.`);
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#7663A8] px-4 text-xs font-semibold text-white transition hover:bg-[#655296]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Acknowledge Alert</span>
                    </button>
                  )}
                </div>

                {/* Single Quiet Privacy Boundary Pill */}
                <p className="inline-flex items-center gap-2 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-4 py-1.5 text-xs text-[#5C6073]">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#7663A8]" aria-hidden="true" />
                  <span>
                    Strict privacy boundary: private AI companion transcripts remain on the
                    student&apos;s device.
                  </span>
                </p>

                {/* Minimal Welfare Alert Card */}
                <div className="rounded-2xl border border-[#EBCBD9] bg-[#FBEFF3]/55 p-5 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A34B69]">
                    Minimal Welfare Alert Summary
                  </p>
                  <p className="text-sm leading-relaxed text-[#303344]">
                    {selectedAlert.minimalMessage}
                  </p>
                  <p className="text-xs text-[#5C6073]">
                    Pattern duration:{' '}
                    <strong className="font-semibold text-[#303344]">
                      {selectedAlert.durationSummary}
                    </strong>
                  </p>
                </div>

                {/* Assign Support Personnel + Update Status */}
                <div className="grid gap-4 sm:grid-cols-2 border-t border-[#EAE7F2] pt-5">
                  <div className="rounded-2xl border border-[#EAE7F2] bg-[#EBE6F8]/35 p-4 space-y-2.5">
                    <label
                      htmlFor="welfare-assign-select"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#303344]"
                    >
                      <UserCheck className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
                      <span>Assign Counsellor / Support Lead</span>
                    </label>
                    <select
                      id="welfare-assign-select"
                      value={selectedAlert.assignedPersonnel}
                      onChange={(e) => {
                        const person = e.target.value;
                        onAssignPersonnel(selectedAlert.id, person);
                        showNotice(`Assigned ${person} to ${selectedAlert.referenceCode}.`);
                      }}
                      className="h-9 w-full rounded-xl border border-[#EAE7F2] bg-[#FFFFFF] px-3 text-xs font-medium text-[#303344]"
                    >
                      {SUPPORT_PERSONNEL.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-2xl border border-[#EAE7F2] bg-[#FFF9E6]/60 p-4 space-y-2.5">
                    <label
                      htmlFor="welfare-status-select"
                      className="block text-xs font-semibold text-[#303344]"
                    >
                      Update Alert Status
                    </label>
                    <select
                      id="welfare-status-select"
                      value={selectedAlert.status}
                      onChange={(e) => {
                        const next = e.target.value as WelfareRecordStatus;
                        onUpdateAlertStatus(selectedAlert.id, next);
                        showNotice(`Updated ${selectedAlert.referenceCode} status to ${next}.`);
                      }}
                      className="h-9 w-full rounded-xl border border-[#EAE7F2] bg-[#FFFFFF] px-3 text-xs font-medium text-[#303344]"
                    >
                      <option value="Pending Review">Pending Review</option>
                      <option value="Acknowledged">Acknowledged</option>
                      <option value="Outreach Initiated">Outreach Initiated</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
