import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  HeartHandshake,
  LifeBuoy,
  PhoneCall,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { fetchUrgentHelpOverview, simulateCrisisPlan } from '../lib/api';
import type { SessionInfo, SupportContact, UrgentHelpOverview } from '../types';

interface UrgentHelpPageProps {
  session: SessionInfo;
  supportTier?: 1 | 2 | 3;
  supportCircle?: SupportContact[];
  onOpenCounsellorCareCard?: () => void;
  onOpenSupportCircle?: () => void;
  onBackToToday: () => void;
}

export function UrgentHelpPage({
  session,
  supportTier = 1,
  supportCircle = [],
  onOpenCounsellorCareCard,
  onOpenSupportCircle,
  onBackToToday,
}: UrgentHelpPageProps) {
  const [overview, setOverview] = useState<UrgentHelpOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [simResult, setSimResult] = useState<string | null>(null);
  const [immediateRequestSent, setImmediateRequestSent] = useState(false);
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
    <div className="mx-auto max-w-4xl animate-pb-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToToday}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-sm font-medium text-[#303344] hover:bg-[#EBE6F8]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return to Dashboard</span>
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEFF3] px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-[#A34B69]">
          <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
          Urgent Help · Independent of Tiers
        </span>
      </div>

      {/* Hero Notice */}
      <section className="rounded-3xl border border-[#A34B69]/30 bg-gradient-to-br from-[#FBEFF3] via-white to-[#EBE6F8]/60 p-6 shadow-xs space-y-3">
        <h1 className="font-student-display text-3xl sm:text-4xl text-[#303344]">
          Immediate Human Support
        </h1>
        <p className="text-sm leading-relaxed text-[#303344]">
          <strong>
            {supportTier === 3
              ? 'Tier 3 safety support is active immediately.'
              : 'Immediate safety support is active whenever you need it.'}
          </strong>{' '}
          You do not need a score threshold, check-in wait, or Care Card opt-in to reach a real
          person—student edit/approve Care Card sharing (&ldquo;send or not&rdquo;) is reserved
          strictly for Tier 2.
        </p>

        {overview && (
          <p className="rounded-2xl border border-[#EAE7F2] bg-white/85 p-3 text-xs text-[#5C6073]">
            {overview.demo_notice}
          </p>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#A34B69] bg-[#FBEFF3] p-4 text-sm text-[#303344]"
        >
          {error}
        </div>
      )}

      {/* 4 Core Immediate Support Options */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* 1. Request Immediate Human Support */}
        <section className="flex flex-col justify-between rounded-3xl border border-[#A34B69]/35 bg-white p-5 shadow-xs space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#A34B69]">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>Immediate Human Handoff</span>
            </div>
            <h2 className="text-lg font-bold text-[#303344]">Request immediate human support</h2>
            <p className="text-xs leading-relaxed text-[#5C6073]">
              Connects you directly with an on-call human responder (simulated locally in this
              prototype — nothing is triggered silently without your tap).
            </p>
          </div>

          {immediateRequestSent ? (
            <div
              role="status"
              className="rounded-2xl border border-[#4E745E]/30 bg-[#EAF2EB] p-3.5 text-xs font-medium text-[#303344]"
            >
              <div className="flex items-center gap-1.5 font-bold text-[#4E745E]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Simulated immediate support request logged</span>
              </div>
              <p className="mt-1">
                In a live campus deployment, an on-call human responder would be alerted right now.
                No AI chat transcripts were attached.
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setImmediateRequestSent(true)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#A34B69] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#8A3D58]"
            >
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
              <span>Request immediate human support</span>
            </button>
          )}
        </section>

        {/* 2. Talk to a Counsellor */}
        <section className="flex flex-col justify-between rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#7663A8]">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>Campus Counselling</span>
            </div>
            <h2 className="text-lg font-bold text-[#303344]">Talk to a counsellor</h2>
            <p className="text-xs leading-relaxed text-[#5C6073]">
              Campus Counseling (Dr. Priya Nair &amp; intake team) offers confidential same-day /
              next-day triage conversations.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {supportTier === 3 ? (
              <button
                type="button"
                onClick={() =>
                  setManualChoice(
                    'Direct Campus Counselling handoff requested with Dr. Priya Nair & intake team (no Care Card edit/approve delay; private AI chats remain hidden).'
                  )
                }
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#A34B69] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8A3D58]"
              >
                <span>Direct Counselling Handoff</span>
              </button>
            ) : (
              onOpenCounsellorCareCard && (
                <button
                  type="button"
                  onClick={onOpenCounsellorCareCard}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#7663A8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#655296]"
                >
                  <span>Open Counsellor Care Card</span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={() =>
                setManualChoice(
                  'Selected: walk-in or direct call to Campus Counseling Care Suite 102.'
                )
              }
              className="min-h-[44px] rounded-xl border border-[#EAE7F2] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#303344] hover:bg-[#EBE6F8]"
            >
              Walk-in Info
            </button>
          </div>
        </section>

        {/* 3. Institutional Emergency Contact */}
        <section className="rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#5F7594]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Institutional Emergency Contact</span>
          </div>
          <h2 className="text-lg font-bold text-[#303344]">Campus 24/7 Care &amp; Safety</h2>
          <div className="space-y-2 text-xs text-[#303344]">
            <div className="rounded-2xl bg-[#FFFBEB] p-3 border border-[#F3E2A3]">
              <p className="font-bold">Campus After-Hours Crisis &amp; Security Desk</p>
              <p className="mt-0.5 text-[#5C6073]">
                24/7 On-Call Duty Officer · Ext. 4911
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF9F6] p-3">
              <p className="font-bold">Dean of Students On-Call</p>
              <p className="mt-0.5 text-[#5C6073]">
                Student Care &amp; Welfare Office · Urgent accommodation &amp; support
              </p>
            </div>
          </div>
        </section>

        {/* 4. Trusted Contact Information (from Support Circle) */}
        <section className="rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#4E745E]">
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>Trusted Contact Information</span>
            </div>
            {onOpenSupportCircle && (
              <button
                type="button"
                onClick={onOpenSupportCircle}
                className="text-xs font-semibold text-[#4E745E] hover:underline"
              >
                Edit Circle
              </button>
            )}
          </div>
          <h2 className="text-lg font-bold text-[#303344]">Your Support Circle</h2>

          {supportCircle.length > 0 ? (
            <div className="space-y-2">
              {supportCircle.map((person) => (
                <div
                  key={person.id}
                  className="flex items-center justify-between rounded-2xl border border-[#EAE7F2] bg-[#EAF2EB]/60 p-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#303344]">{person.name}</p>
                    <p className="text-xs text-[#5C6073]">
                      {person.relationship} · {person.contactInfo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setManualChoice(
                        `Prepared private reach-out reminder for ${person.name} (${person.contactInfo}). No automatic message was sent.`
                      )
                    }
                    className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#4E745E] shadow-2xs hover:bg-[#FAF9F6]"
                  >
                    Reach out
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#EAE7F2] bg-[#FAF9F6] p-3.5 text-xs text-[#5C6073]">
              No personal trusted contact saved right now. You can use the national helplines or
              campus counselling options on this page anytime.
            </div>
          )}
        </section>
      </div>

      {manualChoice && (
        <div
          role="status"
          className="rounded-2xl border border-[#EAE7F2] bg-white p-4 text-sm text-[#303344] shadow-xs"
        >
          {manualChoice}
        </div>
      )}

      {/* Preserved Ulysses Contract & Public Crisis Directory */}
      {loading ? (
        <div className="rounded-2xl border border-[#EAE7F2] bg-white p-5 text-sm text-[#5C6073]">
          Loading saved safety plan &amp; crisis directory…
        </div>
      ) : (
        overview && (
          <>
            {overview.crisis_plan && (
              <section
                aria-labelledby="saved-plan-heading"
                className="space-y-3 rounded-3xl border border-[#7663A8]/35 bg-[#EBE6F8] p-5"
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#7663A8]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Your saved calm-state plan (Ulysses Contract)</span>
                </div>
                <h2 id="saved-plan-heading" className="text-lg font-bold text-[#303344]">
                  Pre-authorized next step
                </h2>
                <p className="text-sm text-[#303344]">
                  <strong>Authorized action:</strong> {overview.crisis_plan.authorized_action}
                </p>
                <p className="text-sm text-[#303344]">
                  <strong>Authorized recipient:</strong> {overview.crisis_plan.authorized_recipient}
                </p>
                {overview.crisis_plan.notes && (
                  <p className="text-xs text-[#5C6073]">Notes: {overview.crisis_plan.notes}</p>
                )}

                <button
                  type="button"
                  onClick={handleSimulatePlan}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#655296]"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>Preview pre-authorized action</span>
                </button>

                {simResult && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#EAE7F2] bg-white p-3 text-sm text-[#303344]"
                  >
                    {simResult}
                  </div>
                )}
              </section>
            )}

            <section aria-labelledby="resources-heading" className="space-y-3">
              <h2 id="resources-heading" className="text-lg font-bold text-[#303344]">
                External &amp; Campus Crisis Lines
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {overview.resources.map((res) => (
                  <div
                    key={res.id}
                    className="space-y-1.5 rounded-2xl border border-[#EAE7F2] bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#303344]">{res.title}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          res.configured
                            ? 'bg-[#EAF2EB] text-[#4E745E]'
                            : 'bg-[#FBEFF3] text-[#A34B69]'
                        }`}
                      >
                        {res.configured ? 'Public resource' : 'Unconfigured'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#303344]">{res.contact}</p>
                    <p className="text-xs text-[#5C6073]">{res.availability}</p>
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
