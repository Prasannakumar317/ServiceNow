import { useEffect, useState } from 'react';
import { CalendarCheck, Clock, RefreshCw, ShieldAlert, ShieldOff } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { fetchMyTrustReceipts, revokeTrustReceipt } from '../lib/api';
import type { SessionInfo, TrustReceipt } from '../types';

interface TrustReceiptPageProps {
  session: SessionInfo;
  initialAnnouncement?: string | null;
  onStartCareCard: () => void;
}

const FIELD_DISPLAY: Record<string, string> = {
  context: 'Context',
  key_stressors: 'Key stressors',
  requested_support: 'Requested support',
  seven_day_trend: 'Seven-day trend',
  appointment_slot: 'Appointment slot',
};

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString();
}

export function TrustReceiptPage({
  session,
  initialAnnouncement = null,
  onStartCareCard,
}: TrustReceiptPageProps) {
  const [receipts, setReceipts] = useState<TrustReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(initialAnnouncement);

  const loadReceipts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyTrustReceipts();
      setReceipts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Trust Receipt.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReceipts();
  }, [session.user_id]);

  // Gently poll active receipt so student sees staff views & scheduled appointments live
  useEffect(() => {
    const timer = window.setInterval(() => {
      fetchMyTrustReceipts()
        .then((data) => setReceipts(data))
        .catch(() => {});
    }, 3000);
    return () => window.clearInterval(timer);
  }, [session.user_id]);

  const handleRevoke = async (passportId: string, affectedLanes: string[]) => {
    setRevokingId(passportId);
    setError(null);
    try {
      const updated = await revokeTrustReceipt(passportId);
      setReceipts((prev) =>
        prev.map((r) => (r.passport_id === passportId ? updated : r))
      );
      setAnnouncement(
        `Access revoked immediately for ${affectedLanes.join(' and ')}. Staff can no longer view or update these cases.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke access.');
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-student-display text-3xl text-[#303344]">Trust Receipt</h1>
          <p className="mt-1 text-sm text-[#5C6073]">
            Live record of who holds access, which fields were viewed, confirmed appointments, and
            one-click revocation.
          </p>
        </div>

        <button
          type="button"
          onClick={loadReceipts}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-sm font-medium text-[#303344] hover:bg-[#EBE6F8]"
        >
          <RefreshCw className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {announcement && (
        <div
          role="status"
          className="rounded-2xl border border-[#7663A8]/30 bg-[#EBE6F8] p-4 text-sm font-medium text-[#303344]"
        >
          {announcement}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#A34B69] bg-[#FBEFF3] p-4 text-sm text-[#303344]"
        >
          {error}
        </div>
      )}

      {loading && receipts.length === 0 ? (
        <div className="rounded-2xl border border-[#EAE7F2] bg-white p-6 text-sm text-[#5C6073]">
          Loading Trust Receipt…
        </div>
      ) : receipts.length === 0 ? (
        <div className="rounded-2xl border border-[#EAE7F2] bg-white p-6 text-center">
          <p className="text-base font-medium text-[#303344]">
            You haven&apos;t shared a Care Card yet.
          </p>
          <p className="mt-1 text-sm text-[#5C6073]">
            Your private reflections stay on your device until you review and approve a Care Card.
          </p>
          <button
            type="button"
            onClick={onStartCareCard}
            className="mt-4 min-h-[44px] rounded-xl bg-[#7663A8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#655296]"
          >
            Draft a Care Card
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {receipts.map((receipt) => {
            const laneNames = receipt.grants.map((g) => g.lane_label);

            return (
              <article
                key={receipt.passport_id}
                className="space-y-5 rounded-2xl border border-[#EAE7F2] bg-white p-5"
              >
                {/* Header & Revoke Control */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAE7F2] pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-[#303344]">
                        Consent Passport ({receipt.passport_id})
                      </h2>
                      {receipt.revoked_at ? (
                        <StatusBadge status="Revoked" />
                      ) : receipt.is_active ? (
                        <StatusBadge status="Active consent" />
                      ) : (
                        <StatusBadge status="Expired" />
                      )}
                    </div>
                    <p className="text-xs text-[#5C6073]">
                      Shared {formatTime(receipt.created_at)} · Consent ends{' '}
                      <strong>{formatTime(receipt.expires_at)}</strong>
                    </p>
                    {receipt.revoked_at && (
                      <p className="text-xs font-semibold text-[#A34B69]">
                        Revoked at {formatTime(receipt.revoked_at)} — history retained below for
                        your records.
                      </p>
                    )}
                  </div>

                  {receipt.is_active && (
                    <div className="flex flex-col items-start sm:items-end gap-1.5">
                      <button
                        type="button"
                        disabled={revokingId === receipt.passport_id}
                        onClick={() => handleRevoke(receipt.passport_id, laneNames)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#A34B69] bg-white px-4 py-2 text-sm font-semibold text-[#A34B69] hover:bg-[#FBEFF3] disabled:opacity-50"
                      >
                        <ShieldOff className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {revokingId === receipt.passport_id ? 'Revoking…' : 'Revoke Access'}
                        </span>
                      </button>
                      <p className="text-xs text-[#5C6073]">
                        Immediately ends access for {laneNames.join(' & ')}.
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirmed Appointments Section (Separate) */}
                <section aria-label="Confirmed appointments" className="space-y-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-[#5C6073]">
                    Confirmed first-contact appointments
                  </h3>
                  {receipt.appointments.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#EAE7F2] p-3 text-sm text-[#5C6073]">
                      No appointment slot confirmed yet.
                    </p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {receipt.appointments.map((appt) => (
                        <div
                          key={appt.case_id}
                          className="rounded-xl border border-[#7663A8]/25 bg-[#EBE6F8] p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#303344]">
                              <CalendarCheck
                                className="h-4 w-4 text-[#7663A8]"
                                aria-hidden="true"
                              />
                              {appt.lane_label}
                            </span>
                            <StatusBadge status={appt.status} />
                          </div>
                          <p className="mt-1 text-sm font-medium text-[#303344]">
                            {appt.slot_label}
                          </p>
                          <p className="mt-0.5 text-xs text-[#5C6073]">
                            Staff contact: {appt.staff_name} · Case {appt.case_reference}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Per-Department Permissions (Shown even before anyone opens the card) */}
                <section aria-label="Department permissions" className="space-y-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-[#5C6073]">
                    Department permissions &amp; expiry
                  </h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    {receipt.grants.map((grant) => (
                      <div
                        key={grant.lane}
                        className="rounded-xl border border-[#EAE7F2] bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#303344]">
                            {grant.lane_label}
                          </span>
                          {grant.case_status && <StatusBadge status={grant.case_status} />}
                        </div>
                        <p className="mt-1 text-xs text-[#5C6073]">
                          Case {grant.case_reference} · Expires {formatTime(receipt.expires_at)}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {grant.granted_fields.map((f) => (
                            <span
                              key={f}
                              className="rounded-full bg-[#EBE6F8] px-2.5 py-0.5 text-xs font-medium text-[#303344]"
                            >
                              {FIELD_DISPLAY[f] ?? f}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Chronological Disclosure Activity List */}
                <section aria-label="Disclosure activity log" className="space-y-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-[#5C6073]">
                    Activity &amp; disclosure history
                  </h3>
                  <ul className="divide-y divide-[#EAE7F2] rounded-xl border border-[#EAE7F2] bg-white">
                    {receipt.audit_history.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#303344]">
                              {entry.actor_name}
                            </span>
                            {entry.actor_lane_label && (
                              <span className="rounded-full bg-[#EBE6F8] px-2 py-0.5 text-xs font-medium text-[#7663A8]">
                                {entry.actor_lane_label}
                              </span>
                            )}
                            <span className="text-xs text-[#5C6073]">
                              {entry.action === 'case_viewed' && 'viewed approved fields'}
                              {entry.action === 'trend_viewed' && 'viewed seven-day trend'}
                              {entry.action === 'consent_granted' && 'consent granted'}
                              {entry.action === 'consent_revoked' && 'revoked consent'}
                              {entry.action === 'slot_confirmed' && 'confirmed appointment slot'}
                              {entry.action === 'status_updated' && 'updated case status'}
                            </span>
                          </div>
                          {entry.disclosed_fields.length > 0 && (
                            <p className="text-xs text-[#5C6073]">
                              Fields:{' '}
                              {entry.disclosed_fields
                                .map((f) => FIELD_DISPLAY[f] ?? f)
                                .join(', ')}
                            </p>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-[#5C6073]">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatTime(entry.created_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                {!receipt.is_active && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#EAE7F2] bg-[#FBEFF3]/60 p-3 text-xs text-[#A34B69]">
                    <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Staff access is closed. This Trust Receipt and its audit history remain
                      available only to you.
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
