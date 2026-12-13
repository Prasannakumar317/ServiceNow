import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { approveAndShareCareCard } from '../lib/api';
import {
  ALL_LANES,
  CONCERN_OPTIONS,
  draftCareCardFromSignals,
  suggestedLanesForConcerns,
} from '../lib/careCardDraft';
import type {
  LaneGrantInput,
  LaneSlug,
  StaffCaseSummary,
  TimelineResponse,
} from '../types';

const LANE_RECIPIENT_NAMES: Record<LaneSlug, string> = {
  academic_advising: 'Jordan Alvarez',
  counseling: 'Dr. Priya Nair',
  financial_aid: 'Elena Brooks',
  peer_pod: 'Samira Chen',
};

const FIELD_LABELS: Record<string, string> = {
  context: 'Context',
  key_stressors: 'Key stressors',
  requested_support: 'Requested support',
  seven_day_trend: 'Seven-day trend chart',
};

interface CareCardWizardPageProps {
  timeline: TimelineResponse | null;
  onCancel: () => void;
  onSharedSuccess: (announcement: string) => void;
  onRecordShared?: (announcement: string) => void;
}

type WizardStep = 1 | 2 | 3;

function defaultFutureExpiryInput(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function CareCardWizardPage({
  timeline,
  onCancel,
  onSharedSuccess,
  onRecordShared,
}: CareCardWizardPageProps) {
  const [step, setStep] = useState<WizardStep>(1);

  // Step 1: Concerns & 3 editable lines (drafted from aggregate signals, never chat text)
  const [selectedConcerns, setSelectedConcerns] = useState<string[]>([
    'coursework',
    'emotional',
  ]);
  const initialDraft = useMemo(
    () => draftCareCardFromSignals(timeline?.current_day ?? null, ['coursework', 'emotional']),
    [timeline?.current_day]
  );

  const [contextText, setContextText] = useState(initialDraft.context);
  const [stressorsText, setStressorsText] = useState(initialDraft.key_stressors);
  const [requestText, setRequestText] = useState(initialDraft.requested_support);

  // Step 2: Default to sharing NOTHING!
  const [selectedLanes, setSelectedLanes] = useState<Record<LaneSlug, boolean>>({
    academic_advising: false,
    counseling: false,
    financial_aid: false,
    peer_pod: false,
  });
  const [lanePermissions, setLanePermissions] = useState<
    Record<
      LaneSlug,
      {
        allow_context: boolean;
        allow_key_stressors: boolean;
        allow_requested_support: boolean;
        allow_trend: boolean;
      }
    >
  >({
    academic_advising: {
      allow_context: false,
      allow_key_stressors: false,
      allow_requested_support: false,
      allow_trend: false,
    },
    counseling: {
      allow_context: false,
      allow_key_stressors: false,
      allow_requested_support: false,
      allow_trend: false,
    },
    financial_aid: {
      allow_context: false,
      allow_key_stressors: false,
      allow_requested_support: false,
      allow_trend: false,
    },
    peer_pod: {
      allow_context: false,
      allow_key_stressors: false,
      allow_requested_support: false,
      allow_trend: false,
    },
  });

  // On phones, open one department at a time
  const [mobileActiveLane, setMobileActiveLane] = useState<LaneSlug>('academic_advising');
  const [expiryLocal, setExpiryLocal] = useState<string>(defaultFutureExpiryInput);

  // Step 3: Shared confirmation state + stable idempotency key
  const [sharedCases, setSharedCases] = useState<StaffCaseSummary[]>([]);
  const [sharedMessage, setSharedMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState<string>(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  const suggestedLanes = useMemo(
    () => suggestedLanesForConcerns(selectedConcerns),
    [selectedConcerns]
  );

  const toggleConcern = (id: string) => {
    setSelectedConcerns((prev) => {
      const next = prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id];
      const redrafted = draftCareCardFromSignals(timeline?.current_day ?? null, next);
      setContextText(redrafted.context);
      setStressorsText(redrafted.key_stressors);
      return next;
    });
  };

  const activeGrants: LaneGrantInput[] = useMemo(() => {
    return ALL_LANES.filter((l) => selectedLanes[l.lane]).map((l) => ({
      lane: l.lane,
      ...lanePermissions[l.lane],
    }));
  }, [selectedLanes, lanePermissions]);

  const expiryIso = useMemo(() => {
    const parsed = new Date(expiryLocal);
    return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString();
  }, [expiryLocal]);

  const isExpiryFuture = useMemo(() => {
    const parsed = new Date(expiryLocal);
    return !Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now();
  }, [expiryLocal]);

  const validationError = useMemo(() => {
    if (!contextText.trim() || !stressorsText.trim() || !requestText.trim()) {
      return 'All three Care Card lines (Context, Key stressors, Requested support) are required.';
    }
    if (activeGrants.length === 0) {
      return 'Select at least one department lane to share with.';
    }
    for (const g of activeGrants) {
      if (!g.allow_context && !g.allow_key_stressors && !g.allow_requested_support) {
        const label = ALL_LANES.find((l) => l.lane === g.lane)?.label ?? g.lane;
        return `Select at least one Care Card line (Context, Key stressors, or Requested support) for ${label}.`;
      }
    }
    if (!isExpiryFuture) {
      return 'Consent expiry must be in the future.';
    }
    return null;
  }, [contextText, stressorsText, requestText, activeGrants, isExpiryFuture]);

  const handleApproveAndShare = async () => {
    if (validationError || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await approveAndShareCareCard({
        context: contextText,
        key_stressors: stressorsText,
        requested_support: requestText,
        selected_concerns: selectedConcerns,
        expires_at: expiryIso,
        grants: activeGrants,
        idempotency_key: idempotencyKey,
      });
      const recipientList = result.cases
        .map((c) => `${LANE_RECIPIENT_NAMES[c.lane]} (${c.lane_label})`)
        .join(' and ');
      const announcement = `Care Card shared with ${recipientList}.`;
      setSharedCases(result.cases);
      setSharedMessage(announcement);
      onRecordShared?.(announcement);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve and share Care Card.');
    } finally {
      setSubmitting(false);
    }
  };

  const setLaneChecked = (lane: LaneSlug, checked: boolean) => {
    setSelectedLanes((prev) => ({ ...prev, [lane]: checked }));
    if (checked) {
      setMobileActiveLane(lane);
    } else {
      setLanePermissions((prev) => ({
        ...prev,
        [lane]: {
          allow_context: false,
          allow_key_stressors: false,
          allow_requested_support: false,
          allow_trend: false,
        },
      }));
    }
  };

  const toggleGrantField = (
    lane: LaneSlug,
    field: 'allow_context' | 'allow_key_stressors' | 'allow_requested_support' | 'allow_trend'
  ) => {
    setSelectedLanes((prev) => ({ ...prev, [lane]: true }));
    setLanePermissions((prev) => ({
      ...prev,
      [lane]: {
        ...prev[lane],
        [field]: !prev[lane][field],
      },
    }));
  };

  const stepLabels: Array<{ num: WizardStep; title: string }> = [
    { num: 1, title: 'Edit card' },
    { num: 2, title: 'Choose access' },
    { num: 3, title: 'Shared' },
  ];

  return (
    <div className="space-y-6">
      {/* Sticky Top Action / Navigation Bar so Back & Dismiss stay visible above mobile keyboard */}
      <div className="sticky top-[69px] z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAE7F2] bg-white/95 p-3 shadow-sm backdrop-blur">
        <div className="flex items-center gap-2">
          {step === 2 && (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-sm font-medium text-[#303344] hover:bg-[#EBE6F8]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-sm font-medium text-[#5C6073] hover:bg-[#FBEFF3] hover:text-[#A34B69]"
          >
            {step === 3 ? 'Back to Dashboard' : 'Dismiss without sharing'}
          </button>
        </div>

        <ol className="flex items-center gap-2 text-xs font-medium" aria-label="Care Card steps">
          {stepLabels.map((s) => (
            <li
              key={s.num}
              className={`rounded-full px-3 py-1.5 ${
                step === s.num
                  ? 'bg-[#EBE6F8] font-semibold text-[#7663A8]'
                  : step > s.num
                    ? 'bg-[#FBEFF3] text-[#A34B69]'
                    : 'text-[#5C6073]'
              }`}
            >
              {s.num}. {s.title}
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h1 className="font-student-display text-3xl text-[#303344]">
          {step === 1 && 'Edit your Care Card'}
          {step === 2 && 'Choose department access'}
          {step === 3 && 'Care Card Shared'}
        </h1>
        <p className="mt-1 text-sm text-[#5C6073]">
          {step === 3
            ? 'Your approved summary has been sent only to the respective selected person(s).'
            : 'Drafted from aggregate signals and selected concerns — never from private chat quotes.'}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#A34B69] bg-[#FBEFF3] p-4 text-sm text-[#303344]"
        >
          {error}
        </div>
      )}

      {/* STEP 1: Edit card */}
      {step === 1 && (
        <div className="space-y-5 rounded-2xl border border-[#EAE7F2] bg-white p-5">
          <div>
            <span className="block text-sm font-semibold text-[#303344]">
              What kind of support feels most helpful?
            </span>
            <p className="mt-0.5 text-xs text-[#5C6073]">
              Selecting concerns updates suggested campus departments in the next step.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {CONCERN_OPTIONS.map((opt) => {
                const checked = selectedConcerns.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
                      checked
                        ? 'border-[#7663A8] bg-[#EBE6F8] font-medium text-[#303344]'
                        : 'border-[#EAE7F2] bg-white text-[#303344]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleConcern(opt.id)}
                        className="h-4 w-4 accent-[#7663A8]"
                      />
                      <span>{opt.label}</span>
                    </span>
                    <span className="text-xs text-[#5C6073]">{opt.laneName}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="carecard-context"
                className="block text-sm font-semibold text-[#303344]"
              >
                Context
              </label>
              <textarea
                id="carecard-context"
                rows={2}
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE7F2] bg-white p-3 text-sm text-[#303344]"
              />
            </div>

            <div>
              <label
                htmlFor="carecard-stressors"
                className="block text-sm font-semibold text-[#303344]"
              >
                Key stressors
              </label>
              <textarea
                id="carecard-stressors"
                rows={2}
                value={stressorsText}
                onChange={(e) => setStressorsText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE7F2] bg-white p-3 text-sm text-[#303344]"
              />
            </div>

            <div>
              <label
                htmlFor="carecard-request"
                className="block text-sm font-semibold text-[#303344]"
              >
                Requested support
              </label>
              <textarea
                id="carecard-request"
                rows={2}
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#EAE7F2] bg-white p-3 text-sm text-[#303344]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!contextText.trim() || !stressorsText.trim() || !requestText.trim()}
              onClick={() => setStep(2)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#655296] disabled:opacity-50"
            >
              <span>Next: Choose access</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Choose access (defaults to sharing nothing; one department at a time on mobile) */}
      {step === 2 && (
        <div className="space-y-5 rounded-2xl border border-[#EAE7F2] bg-white p-5">
          <div className="rounded-xl border border-[#EAE7F2] bg-[#EBE6F8]/70 p-3.5 text-sm text-[#303344]">
            <div className="flex items-center gap-2 font-semibold text-[#7663A8]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Default: nothing is shared</span>
            </div>
            <p className="mt-1 text-xs text-[#5C6073]">
              Choose each department lane individually and toggle exactly which fields it can see.
              Suggested from your concerns:{' '}
              {suggestedLanes.length > 0
                ? suggestedLanes
                    .map((slug) => ALL_LANES.find((l) => l.lane === slug)?.label)
                    .join(', ')
                : 'None selected'}
              .
            </p>
          </div>

          {/* Mobile Department Switcher (one department open at a time on phones) */}
          <div className="flex flex-wrap gap-1.5 md:hidden" role="tablist" aria-label="Departments">
            {ALL_LANES.map((dept) => {
              const active = mobileActiveLane === dept.lane;
              const enabled = selectedLanes[dept.lane];
              return (
                <button
                  key={dept.lane}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileActiveLane(dept.lane)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold ${
                    active
                      ? 'border-[#7663A8] bg-[#EBE6F8] text-[#7663A8]'
                      : 'border-[#EAE7F2] bg-white text-[#303344]'
                  }`}
                >
                  {dept.label} {enabled ? '✓' : ''}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {ALL_LANES.map((dept) => {
              const isEnabled = selectedLanes[dept.lane];
              const perms = lanePermissions[dept.lane];
              const isSuggested = suggestedLanes.includes(dept.lane);
              const hiddenOnMobile = mobileActiveLane !== dept.lane;
              const selectedFieldCount =
                Number(perms.allow_context) +
                Number(perms.allow_key_stressors) +
                Number(perms.allow_requested_support) +
                Number(perms.allow_trend);

              return (
                <fieldset
                  key={dept.lane}
                  className={`${
                    hiddenOnMobile ? 'hidden md:block' : 'block'
                  } rounded-2xl border p-4 ${
                    isEnabled ? 'border-[#7663A8] bg-[#EBE6F8]/35' : 'border-[#EAE7F2] bg-white'
                  }`}
                >
                  <legend className="sr-only">{dept.label} consent permissions</legend>
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) => setLaneChecked(dept.lane, e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#7663A8]"
                      />
                      <div>
                        <span className="text-sm font-semibold text-[#303344]">{dept.label}</span>
                        {isSuggested && (
                          <span className="ml-2 rounded-full bg-[#FBEFF3] px-2 py-0.5 text-[11px] font-semibold text-[#A34B69]">
                            Suggested
                          </span>
                        )}
                        <p className="mt-0.5 text-xs text-[#5C6073]">{dept.description}</p>
                      </div>
                    </label>
                    <span className="shrink-0 rounded-full border border-[#EAE7F2] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5C6073]">
                      {selectedFieldCount} selected
                    </span>
                  </div>

                  <div className="mt-3 space-y-2 border-t border-[#EAE7F2] pt-3">
                    {(
                      [
                        ['allow_context', 'Context'],
                        ['allow_key_stressors', 'Key stressors'],
                        ['allow_requested_support', 'Requested support'],
                        ['allow_trend', 'Seven-day trend chart'],
                      ] as const
                    ).map(([fieldKey, label]) => (
                      <label
                        key={fieldKey}
                        className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#EAE7F2] bg-white px-3 py-2 text-sm"
                      >
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={perms[fieldKey]}
                          onChange={() => toggleGrantField(dept.lane, fieldKey)}
                          className="h-4 w-4 accent-[#7663A8]"
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>

          {/* Consent Expiry Selector */}
          <div className="rounded-2xl border border-[#EAE7F2] bg-white p-4">
            <label
              htmlFor="consent-expiry-input"
              className="block text-sm font-semibold text-[#303344]"
            >
              Consent expires on
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {[
                { label: '24 hours', hours: 24 },
                { label: '3 days', hours: 72 },
                { label: '7 days', hours: 168 },
              ].map((preset) => (
                <button
                  key={preset.hours}
                  type="button"
                  onClick={() => {
                    const d = new Date(Date.now() + preset.hours * 3600 * 1000);
                    const pad = (n: number) => String(n).padStart(2, '0');
                    setExpiryLocal(
                      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
                        d.getHours()
                      )}:${pad(d.getMinutes())}`
                    );
                  }}
                  className="min-h-[44px] rounded-xl border border-[#EAE7F2] bg-[#EBE6F8]/60 px-3 py-2 text-xs font-semibold text-[#303344] hover:bg-[#EBE6F8]"
                >
                  {preset.label}
                </button>
              ))}
              <input
                id="consent-expiry-input"
                type="datetime-local"
                value={expiryLocal}
                onChange={(e) => setExpiryLocal(e.target.value)}
                className="min-h-[44px] rounded-xl border border-[#EAE7F2] bg-white px-3 py-2 text-sm text-[#303344]"
              />
            </div>
          </div>

          {validationError && (
            <p className="text-sm font-medium text-[#A34B69]" role="status">
              {validationError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={Boolean(validationError) || submitting}
              onClick={handleApproveAndShare}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#655296] disabled:opacity-50"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Sharing Care Card…' : 'Next: Preview & share'}</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Care Card Shared Confirmation to Respective Selected Person(s) */}
      {step === 3 && (
        <div
          role="status"
          className="space-y-5 rounded-3xl border border-[#D4E6D7] bg-white p-6 sm:p-8 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EAE7F2] pb-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF2EB] text-[#4E745E]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <span className="inline-flex items-center rounded-full bg-[#EAF2EB] px-3 py-0.5 text-xs font-semibold text-[#4E745E]">
                  Care Card Submitted
                </span>
                <h2 className="mt-1.5 font-student-display text-2xl text-[#303344]">
                  Care Card shared to{' '}
                  {sharedCases
                    .map((c) => `${LANE_RECIPIENT_NAMES[c.lane]} (${c.lane_label})`)
                    .join(' and ')}
                </h2>
                <p className="mt-1 text-sm text-[#5C6073]">
                  Only the specific fields you selected were shared. Private AI chats remain hidden on
                  your device.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {sharedCases.map((c) => (
              <div
                key={c.case_id}
                className="space-y-2.5 rounded-2xl border border-[#EAE7F2] bg-[#FAF9FC] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
                    <span className="text-sm font-bold text-[#303344]">
                      {LANE_RECIPIENT_NAMES[c.lane]}
                    </span>
                  </div>
                  <span className="rounded-full bg-[#EBE6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#655296]">
                    {c.reference_code}
                  </span>
                </div>
                <p className="text-xs font-medium text-[#5C6073]">
                  Department: <strong className="text-[#303344]">{c.lane_label}</strong>
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {c.granted_fields.map((field) => (
                    <span
                      key={field}
                      className="inline-flex items-center gap-1 rounded-full border border-[#EAE7F2] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#303344]"
                    >
                      <Check className="h-3 w-3 text-[#4E745E]" aria-hidden="true" />
                      {FIELD_LABELS[field] ?? field}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#EAE7F2] bg-[#EBE6F8]/60 p-4">
            <div className="flex items-center gap-2 text-xs text-[#5C6073]">
              <Lock className="h-4 w-4 shrink-0 text-[#7663A8]" aria-hidden="true" />
              <span>
                Consent expires <strong className="text-[#303344]">{new Date(expiryLocal).toLocaleString()}</strong>{' '}
                — revoke anytime in Trust Receipt.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSharedSuccess(sharedMessage)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#655296]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>View Trust Receipt</span>
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-[#EAE7F2] bg-white px-4 py-2.5 text-sm font-medium text-[#303344] hover:bg-[#FAF9FC]"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
