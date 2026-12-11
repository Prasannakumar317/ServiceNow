import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Eye, Lock, Send } from 'lucide-react';
import { SignalChart } from '../components/SignalChart';
import { approveAndShareCareCard, previewCareCard } from '../lib/api';
import {
  ALL_LANES,
  CONCERN_OPTIONS,
  draftCareCardFromSignals,
  suggestedLanesForConcerns,
} from '../lib/careCardDraft';
import type {
  LaneGrantInput,
  LaneSlug,
  PreviewProjection,
  TimelineResponse,
} from '../types';

interface CareCardWizardPageProps {
  timeline: TimelineResponse | null;
  onCancel: () => void;
  onSharedSuccess: (announcement: string) => void;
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

  // Step 3: Exact server-computed per-department previews + stable idempotency key
  const [previews, setPreviews] = useState<PreviewProjection[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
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

  // Fetch exact staff-projection previews whenever entering Step 3
  useEffect(() => {
    if (step !== 3 || validationError) return;
    let active = true;
    setPreviewLoading(true);
    setError(null);
    previewCareCard({
      context: contextText,
      key_stressors: stressorsText,
      requested_support: requestText,
      selected_concerns: selectedConcerns,
      expires_at: expiryIso,
      grants: activeGrants,
      idempotency_key: idempotencyKey,
    })
      .then((res) => {
        if (active) setPreviews(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to generate preview.');
        }
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    step,
    validationError,
    contextText,
    stressorsText,
    requestText,
    selectedConcerns,
    expiryIso,
    activeGrants,
    idempotencyKey,
  ]);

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
      const deptList = result.cases.map((c) => c.lane_label).join(' and ');
      onSharedSuccess(`Care Card approved and shared with ${deptList}.`);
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
    { num: 3, title: 'Preview & share' },
  ];

  return (
    <div className="space-y-6">
      {/* Sticky Top Action / Navigation Bar so Back & Dismiss stay visible above mobile keyboard */}
      <div className="sticky top-[69px] z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E0D8E6] bg-white/95 p-3 shadow-sm backdrop-blur">
        <div className="flex items-center gap-2">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E0D8E6] bg-white px-3.5 py-2 text-sm font-medium text-[#19151D] hover:bg-[#F2ECFB]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[#E0D8E6] bg-white px-3.5 py-2 text-sm font-medium text-[#554D5B] hover:bg-[#FCE8F2] hover:text-[#80244F]"
          >
            Dismiss without sharing
          </button>
        </div>

        <ol className="flex items-center gap-2 text-xs font-medium" aria-label="Care Card steps">
          {stepLabels.map((s) => (
            <li
              key={s.num}
              className={`rounded-full px-3 py-1.5 ${
                step === s.num
                  ? 'bg-[#F2ECFB] font-semibold text-[#61289E]'
                  : step > s.num
                    ? 'bg-[#FCE8F2] text-[#80244F]'
                    : 'text-[#554D5B]'
              }`}
            >
              {s.num}. {s.title}
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h1 className="font-student-display text-3xl text-[#19151D]">
          {step === 1 && 'Edit your Care Card'}
          {step === 2 && 'Choose department access'}
          {step === 3 && 'Preview & approve sharing'}
        </h1>
        <p className="mt-1 text-sm text-[#554D5B]">
          Drafted from aggregate signals and selected concerns — never from private chat quotes.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#80244F] bg-[#FCE8F2] p-4 text-sm text-[#19151D]"
        >
          {error}
        </div>
      )}

      {/* STEP 1: Edit card */}
      {step === 1 && (
        <div className="space-y-5 rounded-2xl border border-[#E0D8E6] bg-white p-5">
          <div>
            <span className="block text-sm font-semibold text-[#19151D]">
              What kind of support feels most helpful?
            </span>
            <p className="mt-0.5 text-xs text-[#554D5B]">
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
                        ? 'border-[#61289E] bg-[#F2ECFB] font-medium text-[#19151D]'
                        : 'border-[#E0D8E6] bg-white text-[#19151D]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleConcern(opt.id)}
                        className="h-4 w-4 accent-[#61289E]"
                      />
                      <span>{opt.label}</span>
                    </span>
                    <span className="text-xs text-[#554D5B]">{opt.laneName}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="carecard-context"
                className="block text-sm font-semibold text-[#19151D]"
              >
                Context
              </label>
              <textarea
                id="carecard-context"
                rows={2}
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E0D8E6] bg-white p-3 text-sm text-[#19151D]"
              />
            </div>

            <div>
              <label
                htmlFor="carecard-stressors"
                className="block text-sm font-semibold text-[#19151D]"
              >
                Key stressors
              </label>
              <textarea
                id="carecard-stressors"
                rows={2}
                value={stressorsText}
                onChange={(e) => setStressorsText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E0D8E6] bg-white p-3 text-sm text-[#19151D]"
              />
            </div>

            <div>
              <label
                htmlFor="carecard-request"
                className="block text-sm font-semibold text-[#19151D]"
              >
                Requested support
              </label>
              <textarea
                id="carecard-request"
                rows={2}
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E0D8E6] bg-white p-3 text-sm text-[#19151D]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!contextText.trim() || !stressorsText.trim() || !requestText.trim()}
              onClick={() => setStep(2)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#61289E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4e1f81] disabled:opacity-50"
            >
              <span>Next: Choose access</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Choose access (defaults to sharing nothing; one department at a time on mobile) */}
      {step === 2 && (
        <div className="space-y-5 rounded-2xl border border-[#E0D8E6] bg-white p-5">
          <div className="rounded-xl border border-[#E0D8E6] bg-[#F2ECFB]/70 p-3.5 text-sm text-[#19151D]">
            <div className="flex items-center gap-2 font-semibold text-[#61289E]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Default: nothing is shared</span>
            </div>
            <p className="mt-1 text-xs text-[#554D5B]">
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
                      ? 'border-[#61289E] bg-[#F2ECFB] text-[#61289E]'
                      : 'border-[#E0D8E6] bg-white text-[#19151D]'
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
                    isEnabled ? 'border-[#61289E] bg-[#F2ECFB]/35' : 'border-[#E0D8E6] bg-white'
                  }`}
                >
                  <legend className="sr-only">{dept.label} consent permissions</legend>
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) => setLaneChecked(dept.lane, e.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#61289E]"
                      />
                      <div>
                        <span className="text-sm font-semibold text-[#19151D]">{dept.label}</span>
                        {isSuggested && (
                          <span className="ml-2 rounded-full bg-[#FCE8F2] px-2 py-0.5 text-[11px] font-semibold text-[#80244F]">
                            Suggested
                          </span>
                        )}
                        <p className="mt-0.5 text-xs text-[#554D5B]">{dept.description}</p>
                      </div>
                    </label>
                    <span className="shrink-0 rounded-full border border-[#E0D8E6] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#554D5B]">
                      {selectedFieldCount} selected
                    </span>
                  </div>

                  <div className="mt-3 space-y-2 border-t border-[#E0D8E6] pt-3">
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
                        className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-[#E0D8E6] bg-white px-3 py-2 text-sm"
                      >
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={perms[fieldKey]}
                          onChange={() => toggleGrantField(dept.lane, fieldKey)}
                          className="h-4 w-4 accent-[#61289E]"
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>

          {/* Consent Expiry Selector */}
          <div className="rounded-2xl border border-[#E0D8E6] bg-white p-4">
            <label
              htmlFor="consent-expiry-input"
              className="block text-sm font-semibold text-[#19151D]"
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
                  className="min-h-[44px] rounded-xl border border-[#E0D8E6] bg-[#F2ECFB]/60 px-3 py-2 text-xs font-semibold text-[#19151D] hover:bg-[#F2ECFB]"
                >
                  {preset.label}
                </button>
              ))}
              <input
                id="consent-expiry-input"
                type="datetime-local"
                value={expiryLocal}
                onChange={(e) => setExpiryLocal(e.target.value)}
                className="min-h-[44px] rounded-xl border border-[#E0D8E6] bg-white px-3 py-2 text-sm text-[#19151D]"
              />
            </div>
          </div>

          {validationError && (
            <p className="text-sm font-medium text-[#80244F]" role="status">
              {validationError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={Boolean(validationError)}
              onClick={() => setStep(3)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#61289E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4e1f81] disabled:opacity-50"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>Next: Preview &amp; share</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Exact Per-Department Preview & Approve */}
      {step === 3 && (
        <div className="space-y-5">
          {previewLoading ? (
            <div className="rounded-2xl border border-[#E0D8E6] bg-white p-6 text-sm text-[#554D5B]">
              Generating exact department projections…
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {previews.map((proj) => (
                <section
                  key={proj.lane}
                  aria-label={`Preview for ${proj.lane_label}`}
                  className="space-y-3 rounded-2xl border border-[#E0D8E6] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E0D8E6] pb-3">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#61289E]">
                        Department staff preview
                      </span>
                      <h2 className="text-lg font-bold text-[#19151D]">{proj.lane_label}</h2>
                    </div>
                    <span className="rounded-full bg-[#F2ECFB] px-3 py-1 text-xs font-medium text-[#19151D]">
                      {proj.granted_fields.length} field
                      {proj.granted_fields.length === 1 ? '' : 's'} granted
                    </span>
                  </div>

                  {proj.context !== undefined && (
                    <div className="rounded-xl border border-[#E0D8E6] bg-white p-3">
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#554D5B]">
                        Context
                      </div>
                      <p className="mt-1 text-sm text-[#19151D]">{proj.context}</p>
                    </div>
                  )}

                  {proj.key_stressors !== undefined && (
                    <div className="rounded-xl border border-[#E0D8E6] bg-white p-3">
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#554D5B]">
                        Key stressors
                      </div>
                      <p className="mt-1 text-sm text-[#19151D]">{proj.key_stressors}</p>
                    </div>
                  )}

                  {proj.requested_support !== undefined && (
                    <div className="rounded-xl border border-[#E0D8E6] bg-white p-3">
                      <div className="text-xs font-semibold uppercase tracking-wide text-[#554D5B]">
                        Requested support
                      </div>
                      <p className="mt-1 text-sm text-[#19151D]">{proj.requested_support}</p>
                    </div>
                  )}

                  {proj.trend !== undefined && (
                    <div className="rounded-xl border border-[#E0D8E6] bg-white p-3">
                      <SignalChart
                        visibleDays={proj.trend}
                        title="Seven-day trend (permitted)"
                      />
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}

          {/* Expiry beside Approve & Share */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E0D8E6] bg-[#F2ECFB] p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#554D5B]">
                Consent expires
              </p>
              <p className="text-sm font-semibold text-[#19151D]">
                {new Date(expiryLocal).toLocaleString()}
              </p>
            </div>

            <button
              type="button"
              disabled={Boolean(validationError) || submitting || previewLoading}
              onClick={handleApproveAndShare}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#61289E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4e1f81] disabled:opacity-50"
            >
              {submitting ? (
                <span>Sharing…</span>
              ) : (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Approve &amp; Share</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
