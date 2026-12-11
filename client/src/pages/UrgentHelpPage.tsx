import { useEffect, useState } from 'react';
import { ArrowLeft, LifeBuoy, PhoneCall, ShieldCheck } from 'lucide-react';
import { fetchUrgentHelpOverview, simulateCrisisPlan } from '../lib/api';
import type { SessionInfo, UrgentHelpOverview } from '../types';

interface UrgentHelpPageProps {
  session: SessionInfo;
  onBackToToday: () => void;
}

export function UrgentHelpPage({ session, onBackToToday }: UrgentHelpPageProps) {
  const [overview, setOverview] = useState<UrgentHelpOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [simResult, setSimResult] = useState<string | null>(null);
  const [manualChoice, setManualChoice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchUrgentHelpOverview()
      .then((res) => {
        if (active) setOverview(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load urgent help.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session.user_id]);

  const handleSimulatePlan = async () => {
    setError(null);
    try {
      const res = await simulateCrisisPlan();
      setSimResult(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to simulate action.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToToday}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E0D8E6] bg-white px-3.5 py-2 text-sm font-medium text-[#19151D] hover:bg-[#F2ECFB]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return to Today</span>
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCE8F2] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#80244F]">
          <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
          Tier 3 Urgent Support
        </span>
      </div>

      <section className="rounded-2xl border border-[#E0D8E6] bg-white p-6">
        <h1 className="font-student-display text-3xl sm:text-4xl text-[#19151D]">
          Talk to a human right now
        </h1>
        <p className="mt-2 text-base text-[#19151D]">
          You do not need a Care Card, score, or trend check to reach human support. Choose a
          verified resource or your saved plan below.
        </p>

        {overview && (
          <p className="mt-3 rounded-xl border border-[#E0D8E6] bg-[#F2ECFB]/70 p-3 text-xs text-[#554D5B]">
            {overview.demo_notice}
          </p>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#80244F] bg-[#FCE8F2] p-4 text-sm text-[#19151D]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#E0D8E6] bg-white p-5 text-sm text-[#554D5B]">
          Loading support options…
        </div>
      ) : (
        overview && (
          <>
            {/* Pre-authorized Ulysses Contract OR Manual Next Step */}
            {overview.crisis_plan ? (
              <section
                aria-labelledby="saved-plan-heading"
                className="space-y-3 rounded-2xl border border-[#61289E]/40 bg-[#F2ECFB] p-5"
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#61289E]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Your saved calm-state plan (Ulysses Contract)</span>
                </div>
                <h2 id="saved-plan-heading" className="text-lg font-bold text-[#19151D]">
                  Pre-authorized next step
                </h2>
                <p className="text-sm text-[#19151D]">
                  <strong>Authorized action:</strong> {overview.crisis_plan.authorized_action}
                </p>
                <p className="text-sm text-[#19151D]">
                  <strong>Authorized recipient:</strong> {overview.crisis_plan.authorized_recipient}
                </p>
                {overview.crisis_plan.notes && (
                  <p className="text-xs text-[#554D5B]">
                    Notes: {overview.crisis_plan.notes}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleSimulatePlan}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#61289E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4e1f81]"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>Simulate pre-authorized action (Demo)</span>
                </button>

                {simResult && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#E0D8E6] bg-white p-3 text-sm text-[#19151D]"
                  >
                    {simResult}
                  </div>
                )}
              </section>
            ) : (
              <section
                aria-labelledby="no-plan-heading"
                className="space-y-3 rounded-2xl border border-[#E0D8E6] bg-[#FCE8F2] p-5"
              >
                <h2 id="no-plan-heading" className="text-lg font-bold text-[#19151D]">
                  No pre-saved safety plan on file
                </h2>
                <p className="text-sm text-[#19151D]">
                  Nothing was triggered automatically. Choose a support option directly:
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setManualChoice(
                        'Selected next step: reach out directly to 988 or a trusted person offline. (No automatic call was placed.)'
                      )
                    }
                    className="min-h-[44px] rounded-xl bg-[#61289E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4e1f81]"
                  >
                    I will contact a crisis line now
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setManualChoice(
                        'Selected next step: reach out to a trusted friend, family member, or RA offline.'
                      )
                    }
                    className="min-h-[44px] rounded-xl border border-[#E0D8E6] bg-white px-4 py-2 text-sm font-medium text-[#19151D] hover:bg-[#F2ECFB]"
                  >
                    Reach out to someone I trust
                  </button>
                </div>
                {manualChoice && (
                  <p
                    role="status"
                    className="rounded-xl border border-[#E0D8E6] bg-white p-3 text-sm text-[#19151D]"
                  >
                    {manualChoice}
                  </p>
                )}
              </section>
            )}

            {/* Configured & Explicitly Unconfigured Crisis Resources */}
            <section aria-labelledby="resources-heading" className="space-y-3">
              <h2 id="resources-heading" className="text-lg font-bold text-[#19151D]">
                Crisis &amp; campus contact directory
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {overview.resources.map((res) => (
                  <div
                    key={res.id}
                    className="rounded-2xl border border-[#E0D8E6] bg-white p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#19151D]">{res.title}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          res.configured
                            ? 'bg-[#F2ECFB] text-[#61289E]'
                            : 'bg-[#FCE8F2] text-[#80244F]'
                        }`}
                      >
                        {res.configured ? 'Public resource' : 'Unconfigured'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#19151D]">{res.contact}</p>
                    <p className="text-xs text-[#554D5B]">{res.availability}</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
