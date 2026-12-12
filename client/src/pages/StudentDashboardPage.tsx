import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  HeartHandshake,
  HelpCircle,
  LifeBuoy,
  Lock,
  MessageCircleHeart,
  PhoneCall,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Users,
  Wind,
} from 'lucide-react';
import { SignalChart } from '../components/SignalChart';
import type { StudentTab } from '../components/StudentLayout';
import { DEMO_SCENARIOS, type DemoScenarioConfig } from '../lib/demoScenarios';
import type {
  DemoScenarioId,
  MoodLevel,
  SessionInfo,
  StudentPrototypeData,
  TimelineResponse,
  TrustReceipt,
  WelfareAlert,
} from '../types';

const MOOD_OPTIONS: Array<{ label: MoodLevel; emoji: string }> = [
  { label: 'Very Low', emoji: '🫂' },
  { label: 'Low', emoji: '🌧️' },
  { label: 'Okay', emoji: '🌤️' },
  { label: 'Good', emoji: '🌿' },
  { label: 'Very Good', emoji: '✨' },
];

const MOOD_SCORE: Record<MoodLevel, { pct: number; barColor: string }> = {
  'Very Low': { pct: 24, barColor: 'bg-[#DFA6B8]' },
  Low: { pct: 40, barColor: 'bg-[#C7BEE5]' },
  Okay: { pct: 62, barColor: 'bg-[#F0D37B]' },
  Good: { pct: 80, barColor: 'bg-[#86B094]' },
  'Very Good': { pct: 96, barColor: 'bg-[#8D77C4]' },
};

interface StudentDashboardPageProps {
  session: SessionInfo;
  selectedDay: number;
  timeline: TimelineResponse | null;
  receipts: TrustReceipt[];
  prototypeData: StudentPrototypeData;
  activeScenario: DemoScenarioConfig;
  welfareAlert: WelfareAlert | null;
  demoMode?: boolean;
  onSelectScenario: (id: DemoScenarioId) => void;
  onDeclineTier2: () => void;
  onApproveTier2CareCard: (card: {
    situationSummary: string;
    keyStressors: string;
    routinePattern: string;
    requestedSupport: string;
  }) => Promise<void>;
  onChangeTodayMood: (mood: MoodLevel) => void;
  onQuickPromptToCompanion: (prompt: string) => void;
  onNavigateTab: (tab: StudentTab) => void;
  onOpenCareCard: (tl?: TimelineResponse) => void;
}

export function StudentDashboardPage({
  session,
  selectedDay,
  timeline,
  receipts,
  prototypeData,
  activeScenario,
  welfareAlert,
  demoMode = true,
  onSelectScenario,
  onDeclineTier2,
  onApproveTier2CareCard,
  onChangeTodayMood,
  onQuickPromptToCompanion,
  onNavigateTab,
  onOpenCareCard,
}: StudentDashboardPageProps) {
  const [scenariosOpen, setScenariosOpen] = useState(false);
  const [showWhyTier2, setShowWhyTier2] = useState(false);
  const [moodSavedNote, setMoodSavedNote] = useState(false);

  // Tier 2 inline Care Card flow state: idle -> edit -> preview -> shared
  const [tier2Step, setTier2Step] = useState<'idle' | 'edit' | 'preview' | 'shared'>('idle');
  const [cardSummary, setCardSummary] = useState(
    'Over the past several days I have felt consistently drained and overwhelmed by deadlines.'
  );
  const [cardStressors, setCardStressors] = useState(
    'Late-night study fatigue, competing coursework deadlines, and persistent low mood.'
  );
  const [cardRoutine, setCardRoutine] = useState(
    'Sleep dropped to ~5 hours for multiple nights; pulling back from usual peer routines.'
  );
  const [cardRequest, setCardRequest] = useState(
    'I would appreciate a brief check-in with a campus counsellor to talk through stress and pacing.'
  );
  const [sharingCard, setSharingCard] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const firstName = session.display_name.split(' ')[0];
  const recentSevenDays = prototypeData.moodHistory.slice(-7);
  const nextAppointment = prototypeData.appointments[0] ?? null;
  const activePassportsCount = receipts.filter((r) => r.is_active).length;
  const completedGoalsCount = prototypeData.goals.filter((g) => g.completed).length;
  const currentMoodEmoji =
    MOOD_OPTIONS.find((m) => m.label === prototypeData.todayMood)?.emoji ?? '✨';

  const handleApproveInlineCareCard = async () => {
    setSharingCard(true);
    setShareError(null);
    try {
      await onApproveTier2CareCard({
        situationSummary: cardSummary,
        keyStressors: cardStressors,
        routinePattern: cardRoutine,
        requestedSupport: cardRequest,
      });
      setTier2Step('shared');
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Unable to share Care Card.');
    } finally {
      setSharingCard(false);
    }
  };

  return (
    <div className="animate-pb-in mx-auto max-w-5xl space-y-5">
      {/* Compact Header Strip with Scenario Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[#5C6073]">
          <span className="inline-block h-2 w-2 rounded-full bg-[#7FA88C]" />
          <span>Your Sanctuary</span>
          <span className="text-[#C6C3D4]">/</span>
          <span className="text-[#303344] font-semibold">Day {selectedDay} of 7</span>
        </div>

        {demoMode && (
          <button
            type="button"
            onClick={() => setScenariosOpen((v) => !v)}
            aria-expanded={scenariosOpen}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#655296] shadow-2xs transition hover:bg-[#EBE6F8]/60"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Support Scenarios</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${scenariosOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {/* Collapsible Demo Scenarios Bar */}
      {demoMode && scenariosOpen && (
        <section
          aria-label="Support Scenario Switcher"
          className="rounded-2xl border border-[#DFD8F2] bg-[#FFFFFF] p-4 shadow-2xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#655296]">Switch Check-In Scenario</span>
            <span className="text-xs text-[#5C6073]">{activeScenario.tierLabel}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_SCENARIOS.map((sc) => {
              const active = sc.id === activeScenario.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setTier2Step('idle');
                    setShowWhyTier2(false);
                    onSelectScenario(sc.id);
                  }}
                  aria-pressed={active}
                  className={`min-h-[32px] rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-[#7663A8] bg-[#7663A8] text-white'
                      : 'border-[#EAE7F2] bg-[#FAF9FC] text-[#303344] hover:bg-[#EBE6F8]/70'
                  }`}
                >
                  {sc.shortLabel}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* TOP SUNLIT WELCOME BANNER */}
      <section
        className="relative overflow-hidden rounded-[24px] border border-[#EAE7F2] p-6 sm:p-8 shadow-[0_14px_38px_-24px_rgba(48,51,68,0.14)]"
        style={{
          background: 'linear-gradient(125deg, #FFFFFF 0%, #FAF8FF 55%, #FFF9E6 100%)',
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE1BA] bg-[#FFF9E6] px-3 py-0.5 text-[11.5px] font-semibold text-[#7A6218]">
                <Sparkles className="h-3 w-3 text-[#C89F35]" aria-hidden="true" />
                Day {selectedDay} of 7
              </span>
              <span
                className={`inline-flex items-center rounded-full px-3 py-0.5 text-[11.5px] font-semibold ${
                  activeScenario.tier === 3
                    ? 'border border-[#EBCBD9] bg-[#FBEFF3] text-[#A34B69]'
                    : activeScenario.tier === 2
                      ? 'border border-[#D8CCF5] bg-[#EBE6F8] text-[#655296]'
                      : 'border border-[#D4E6D7] bg-[#EAF2EB] text-[#4E745E]'
                }`}
              >
                {activeScenario.tierLabel}
              </span>
            </div>

            <h1 className="font-student-display text-3xl sm:text-[38px] leading-[1.15] text-[#303344]">
              Good morning, {firstName}
            </h1>

            <p className="max-w-xl text-sm sm:text-[15px] leading-relaxed text-[#5C6073]">
              {activeScenario.summary}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('companion')}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#7663A8] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(118,99,168,0.45)] transition hover:bg-[#655296]"
              >
                <MessageCircleHeart className="h-4 w-4" aria-hidden="true" />
                <span>Talk with AI Companion</span>
              </button>

              {activeScenario.tier === 3 ? (
                <button
                  type="button"
                  onClick={() => onNavigateTab('urgent-help')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#A34B69] px-4 text-sm font-semibold text-white transition hover:bg-[#8A3D58]"
                >
                  <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                  <span>Immediate Human Support</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenCareCard(timeline ?? undefined)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DFD8F2] bg-[#FFFFFF] px-4 text-sm font-medium text-[#303344] transition hover:bg-[#EBE6F8]/60"
                >
                  <span>Care Card Wizard</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Warm Meadow Companion & Current Mood Pill */}
          <div className="md:col-span-4 flex flex-col items-start md:items-end justify-between gap-3">
            <div className="flex items-center gap-3 rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF]/90 px-4 py-3 shadow-2xs">
              <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF6DC] border border-[#EFE1BA] shrink-0">
                <svg viewBox="0 0 48 48" className="h-9 w-9 animate-pb-float" aria-hidden="true">
                  <ellipse cx="24" cy="27" rx="12" ry="11" fill="#F2C382" />
                  <ellipse cx="13" cy="25" rx="3.5" ry="7" transform="rotate(14 13 25)" fill="#CA8847" />
                  <ellipse cx="35" cy="25" rx="3.5" ry="7" transform="rotate(-14 35 25)" fill="#CA8847" />
                  <ellipse cx="24" cy="30" rx="6" ry="4.5" fill="#FFF3DC" />
                  <circle cx="19.5" cy="23.5" r="1.7" fill="#2A2833" />
                  <circle cx="28.5" cy="23.5" r="1.7" fill="#2A2833" />
                  <ellipse cx="24" cy="28" rx="2.2" ry="1.6" fill="#2A2833" />
                  <path d="M21.5 31 Q24 33.5 26.5 31" stroke="#8C5236" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                </svg>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7663A8]">
                  Today&apos;s Mood
                </p>
                <p className="text-sm font-semibold text-[#303344]">
                  {currentMoodEmoji} {prototypeData.todayMood}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('mood')}
                  className="text-[11.5px] font-medium text-[#7663A8] hover:underline"
                >
                  Update log &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STRUCTURED 12-COLUMN SANCTUARY BENTO GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Active Tier Card + Weekly Mood Rhythm */}
        <div className="lg:col-span-7 space-y-5">
          {/* TIER 2: Gentle Check-In Card */}
          {activeScenario.id === 'tier2_recommended' && (
            <section
              aria-labelledby="tier2-heading"
              className="rounded-[24px] border border-[#D8CCF5] bg-[#EBE6F8]/55 p-6 sm:p-7 space-y-4"
            >
              {tier2Step === 'idle' && (
                <>
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#655296]">
                      <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                      <span>Gentle Check-In</span>
                    </div>
                    <h2
                      id="tier2-heading"
                      className="font-student-display text-2xl leading-snug text-[#303344]"
                    >
                      Would you like to talk to a counsellor?
                    </h2>
                    <p className="text-sm leading-relaxed text-[#5C6073]">
                      Take your time—nothing is shared without your approval. If you choose yes,
                      you&apos;ll edit and preview a short Care Card first.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setTier2Step('edit')}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#7663A8] px-5 text-sm font-semibold text-white transition hover:bg-[#655296]"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Review Care Card</span>
                    </button>

                    <button
                      type="button"
                      onClick={onDeclineTier2}
                      className="inline-flex h-10 items-center rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-4 text-sm font-medium text-[#5C6073] transition hover:text-[#303344]"
                    >
                      Not right now
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowWhyTier2((v) => !v)}
                      className="inline-flex h-9 items-center gap-1.5 px-2 text-xs font-medium text-[#655296] hover:underline"
                    >
                      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{showWhyTier2 ? 'Hide signal reason' : 'Why am I seeing this?'}</span>
                    </button>
                  </div>

                  {showWhyTier2 && timeline && (
                    <div className="rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF] p-4 space-y-3">
                      <p className="text-xs font-medium text-[#303344]">{timeline.current_day.reason}</p>
                      <SignalChart
                        visibleDays={timeline.visible_days}
                        title="Sustained pattern (Days 1–5)"
                      />
                    </div>
                  )}
                </>
              )}

              {/* Step: Edit 4-line Care Card */}
              {tier2Step === 'edit' && (
                <div className="space-y-4 rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE7F2] pb-3">
                    <div>
                      <h2 className="text-base font-semibold text-[#303344]">
                        Edit your Care Card (4 lines)
                      </h2>
                      <p className="text-xs text-[#5C6073]">
                        Zero raw chat quotes—edit any line freely before previewing.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTier2Step('idle')}
                      className="text-xs font-medium text-[#5C6073] hover:text-[#303344]"
                    >
                      &larr; Back
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="t2-summary" className="block text-xs font-semibold text-[#303344]">
                        1. Situation summary
                      </label>
                      <textarea
                        id="t2-summary"
                        rows={2}
                        value={cardSummary}
                        onChange={(e) => setCardSummary(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] p-2.5 text-sm text-[#303344]"
                      />
                    </div>
                    <div>
                      <label htmlFor="t2-stressors" className="block text-xs font-semibold text-[#303344]">
                        2. Key stressors
                      </label>
                      <textarea
                        id="t2-stressors"
                        rows={2}
                        value={cardStressors}
                        onChange={(e) => setCardStressors(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] p-2.5 text-sm text-[#303344]"
                      />
                    </div>
                    <div>
                      <label htmlFor="t2-routine" className="block text-xs font-semibold text-[#303344]">
                        3. Sleep &amp; routine pattern
                      </label>
                      <textarea
                        id="t2-routine"
                        rows={2}
                        value={cardRoutine}
                        onChange={(e) => setCardRoutine(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] p-2.5 text-sm text-[#303344]"
                      />
                    </div>
                    <div>
                      <label htmlFor="t2-request" className="block text-xs font-semibold text-[#303344]">
                        4. Requested support
                      </label>
                      <textarea
                        id="t2-request"
                        rows={2}
                        value={cardRequest}
                        onChange={(e) => setCardRequest(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] p-2.5 text-sm text-[#303344]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setTier2Step('preview')}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#7663A8] px-5 text-sm font-semibold text-white hover:bg-[#655296]"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>Preview Care Card</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Step: Preview & Approve & Share */}
              {tier2Step === 'preview' && (
                <div className="space-y-4 rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE7F2] pb-3">
                    <div>
                      <span className="text-xs font-semibold text-[#655296]">Counsellor Preview</span>
                      <h2 className="text-base font-semibold text-[#303344]">
                        Exact summary Campus Counseling will see
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTier2Step('edit')}
                      className="text-xs font-medium text-[#655296] hover:underline"
                    >
                      &larr; Edit lines
                    </button>
                  </div>

                  {shareError && (
                    <p
                      role="alert"
                      className="rounded-xl border border-[#EBCBD9] bg-[#FBEFF3] p-3 text-xs font-medium text-[#A34B69]"
                    >
                      {shareError}
                    </p>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] p-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#5C6073]">
                        Situation summary
                      </p>
                      <p className="mt-1 text-sm text-[#303344]">{cardSummary}</p>
                    </div>
                    <div className="rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] p-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#5C6073]">
                        Key stressors
                      </p>
                      <p className="mt-1 text-sm text-[#303344]">{cardStressors}</p>
                    </div>
                    <div className="rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] p-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#5C6073]">
                        Sleep &amp; routine
                      </p>
                      <p className="mt-1 text-sm text-[#303344]">{cardRoutine}</p>
                    </div>
                    <div className="rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] p-3">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#5C6073]">
                        Requested support
                      </p>
                      <p className="mt-1 text-sm text-[#303344]">{cardRequest}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFE1BA] bg-[#FFF9E6] px-4 py-3 text-xs text-[#7A6218]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Private AI chats stay excluded. Expires in 7 days or revoke anytime.
                    </span>
                    <button
                      type="button"
                      disabled={sharingCard}
                      onClick={handleApproveInlineCareCard}
                      className="inline-flex h-9 items-center gap-2 rounded-full bg-[#7663A8] px-5 text-xs font-semibold text-white hover:bg-[#655296] disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{sharingCard ? 'Sharing…' : 'Approve & Share'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Step: Success Message */}
              {tier2Step === 'shared' && (
                <div
                  role="status"
                  className="rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF] p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-[#655296]">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-[#303344]">
                      Care Card Approved &amp; Shared with Campus Counseling
                    </h2>
                  </div>
                  <p className="text-sm leading-relaxed text-[#5C6073]">
                    Dr. Priya Nair&apos;s queue received your approved 4-line summary with zero chat
                    transcripts. You can inspect views or revoke access anytime in Trust Receipt.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigateTab('trust-receipt')}
                      className="h-9 rounded-full bg-[#7663A8] px-4 text-xs font-semibold text-white hover:bg-[#655296]"
                    >
                      View Trust Receipt
                    </button>
                    <button
                      type="button"
                      onClick={() => setTier2Step('idle')}
                      className="h-9 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-4 text-xs font-medium text-[#303344]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* TIER 2 DECLINED */}
          {activeScenario.id === 'tier2_declined' && (
            <section
              role="status"
              className="rounded-[24px] border border-[#EFE1BA] bg-[#FFF9E6] p-6 space-y-3"
            >
              <h2 className="font-student-display text-2xl text-[#303344]">
                That&apos;s completely okay — nothing was shared.
              </h2>
              <p className="text-sm leading-relaxed text-[#5C6073]">
                Everything stays private on your device. Talk with the AI Companion, take a 2-minute
                reset in Calm Toolkit, or revisit this check-in anytime.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('companion')}
                  className="inline-flex h-9 items-center gap-2 rounded-full bg-[#7663A8] px-4 text-xs font-semibold text-white hover:bg-[#655296]"
                >
                  <MessageCircleHeart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open AI Companion</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectScenario('tier2_recommended')}
                  className="h-9 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-4 text-xs font-medium text-[#5C6073] hover:text-[#303344]"
                >
                  Revisit check-in
                </button>
              </div>
            </section>
          )}

          {/* TIER 3: Immediate Safety Support Active (no hesitant opt-in prompt) */}
          {activeScenario.tier === 3 && (
            <section
              aria-labelledby="tier3-heading"
              className="rounded-[24px] border border-[#EBCBD9] bg-[#FBEFF3]/80 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-[#EBCBD9] bg-[#FFFFFF] px-3 py-0.5 text-xs font-semibold text-[#A34B69]">
                  Tier 3 Safety Support Active Immediately · {welfareAlert?.status ?? 'Active'}
                </span>
              </div>
              <h2 id="tier3-heading" className="font-student-display text-2xl text-[#303344]">
                Immediate human safety support is active for you
              </h2>
              <p className="text-sm leading-relaxed text-[#5C6073]">
                {welfareAlert?.minimalMessage ??
                  'Tier 3 safety support is active immediately—there is no Care Card opt-in delay here. Direct crisis helplines and campus human support are ready right now (edit & approve Care Card sharing applies only to Tier 2).'}
              </p>

              {/* Immediate 24/7 Helplines */}
              <div className="grid gap-2.5 sm:grid-cols-3">
                <a
                  href="tel:14416"
                  className="rounded-2xl border border-[#EBCBD9] bg-[#FFFFFF] p-3 text-left transition hover:border-[#A34B69]"
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#A34B69]">
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    Tele-MANAS (24/7)
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-[#303344]">
                    14416 / 1-800-891-4416
                  </span>
                </a>
                <a
                  href="tel:18005990019"
                  className="rounded-2xl border border-[#EBCBD9] bg-[#FFFFFF] p-3 text-left transition hover:border-[#A34B69]"
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#A34B69]">
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    KIRAN (24/7)
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-[#303344]">
                    1800-599-0019
                  </span>
                </a>
                <a
                  href="tel:+919820466726"
                  className="rounded-2xl border border-[#EBCBD9] bg-[#FFFFFF] p-3 text-left transition hover:border-[#A34B69]"
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#A34B69]">
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    AASRA (24/7)
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-[#303344]">
                    +91 9820466726
                  </span>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateTab('urgent-help')}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#A34B69] px-5 text-sm font-semibold text-white hover:bg-[#8A3D58]"
                >
                  <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                  <span>Direct Human Support Handoff</span>
                </button>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6073]">
                  <Lock className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
                  <span>Private AI chats remain hidden.</span>
                </p>
              </div>
            </section>
          )}

          {/* TIER 1: Daily Mood Check-In Card */}
          {activeScenario.tier === 1 && (
            <section
              aria-labelledby="tier1-heading"
              className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-6 shadow-[0_10px_28px_-22px_rgba(48,51,68,0.12)] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="tier1-heading" className="font-student-display text-2xl text-[#303344]">
                    How are you feeling right now?
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5C6073]">
                    Private on-device check-in—tap a mood to log today.
                  </p>
                </div>
                {moodSavedNote && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#4E745E]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Saved
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {MOOD_OPTIONS.map((opt) => {
                  const selected = prototypeData.todayMood === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        onChangeTodayMood(opt.label);
                        setMoodSavedNote(true);
                      }}
                      aria-pressed={selected}
                      className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-2.5 px-2 text-xs font-semibold transition ${
                        selected
                          ? 'border-[#7663A8] bg-[#EBE6F8]/80 text-[#655296] shadow-2xs'
                          : 'border-[#EAE7F2] bg-[#FAF9FC] text-[#5C6073] hover:bg-[#FFF9E6] hover:text-[#303344]'
                      }`}
                    >
                      <span className="text-lg leading-none">{opt.emoji}</span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[#7D8094]">Stays private on your device</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('mood')}
                  className="font-semibold text-[#7663A8] hover:underline"
                >
                  Add sleep &amp; stress notes &rarr;
                </button>
              </div>
            </section>
          )}

          {/* 7-DAY MOOD & CALM RHYTHM CARD */}
          <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-6 shadow-[0_10px_28px_-22px_rgba(48,51,68,0.12)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBE6F8] text-[#7663A8]">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-student-display text-xl text-[#303344]">7-Day Mood Rhythm</h2>
                  <p className="text-xs text-[#5C6073]">Gentle daily check-ins at a glance</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('progress')}
                className="rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-3 py-1 text-xs font-medium text-[#655296] hover:bg-[#EBE6F8]/70"
              >
                My Progress &rarr;
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-3 px-1">
              {recentSevenDays.map((entry) => {
                const style = MOOD_SCORE[entry.mood];
                const dayLabel = entry.dateLabel;
                return (
                  <div key={entry.id} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="w-full max-w-[30px] flex-1 flex items-end justify-center rounded-xl bg-[#FAF9FC] p-1">
                      <div
                        title={`${entry.dateLabel}: ${entry.mood}`}
                        className={`w-full rounded-lg transition-all ${style.barColor}`}
                        style={{ height: `${style.pct}%` }}
                      />
                    </div>
                    <span className="text-[10.5px] font-medium text-[#7D8094]">{dayLabel}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 pt-1 border-t border-[#F2EFF8]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2EB] px-3 py-1 text-xs font-medium text-[#4E745E]">
                <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                {prototypeData.calmMinutesCompleted} calm mins
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF9E6] border border-[#EFE1BA] px-3 py-1 text-xs font-medium text-[#7A6218]">
                {prototypeData.toolkitSessionsCount} grounding pauses
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBE6F8]/75 px-3 py-1 text-xs font-medium text-[#655296]">
                {completedGoalsCount}/{prototypeData.goals.length} gentle habits
              </span>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Companion Quick Chat + Calm Reset + Continuity */}
        <div className="lg:col-span-5 space-y-5">
          {/* Private AI Companion Starter Card */}
          <section
            className="rounded-[24px] border border-[#DFD8F2] p-6 space-y-4 shadow-[0_10px_28px_-22px_rgba(118,99,168,0.18)]"
            style={{
              background: 'linear-gradient(155deg, #F4F0FC 0%, #FFFFFF 65%, #FFF9E6 100%)',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#7663A8]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#6E9E7E]" />
                  Private · On-device
                </span>
                <h2 className="mt-1 font-student-display text-2xl text-[#303344]">
                  AI Companion
                </h2>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFFFFF] border border-[#EAE7F2] text-[#7663A8]">
                <MessageCircleHeart className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#5C6073]">
              {activeScenario.tier === 3
                ? 'Private AI transcripts stay on your device. Tier 3 safety support and 24/7 crisis lines remain active immediately without waiting on a Care Card.'
                : 'Vent about exams, sleep, or friendships at your pace. Never shared unless you approve a Care Card.'}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {[
                'I have exam stress and feel behind',
                'My sleep schedule has been off',
                'Just need a supportive listen',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onQuickPromptToCompanion(prompt)}
                  className="rounded-full border border-[#E2DAF5] bg-[#FFFFFF]/90 px-3 py-1 text-xs font-medium text-[#5C6073] transition hover:border-[#7663A8] hover:text-[#303344]"
                >
                  “{prompt}”
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('companion')}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#7663A8] text-sm font-semibold text-white transition hover:bg-[#655296]"
            >
              <span>Open Private Chat</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>

          {/* 2-Minute Waiting-Room Reset Card */}
          <section className="rounded-[24px] border border-[#D4E4D5] bg-[#EAF2EB]/65 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFFFFF] text-[#4E745E]">
                  <Wind className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="font-student-display text-lg text-[#303344]">2-Minute Calm Reset</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('toolkit')}
                className="rounded-full bg-[#4E745E] px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-[#3F614D]"
              >
                Start
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#4B6354]">
              Guided box breathing, 5-4-3-2-1 grounding, and peaceful study breaks anytime you need
              to settle your mind.
            </p>
          </section>

          {/* Continuity: Appointments, Support Circle & Consent Receipts */}
          <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-5 space-y-3.5">
            <h2 className="font-student-display text-lg text-[#303344]">Support &amp; Continuity</h2>

            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigateTab('appointments')}
                className="flex w-full items-center justify-between rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] px-3.5 py-2.5 text-left transition hover:bg-[#EBE6F8]/50"
              >
                <span className="flex items-center gap-2.5">
                  <CalendarCheck className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-[#303344]">
                      {nextAppointment ? nextAppointment.slotLabel : 'Appointments'}
                    </span>
                    <span className="block text-[11px] text-[#5C6073]">
                      {nextAppointment ? `${nextAppointment.staffName} · ${nextAppointment.status}` : 'Book when you feel ready'}
                    </span>
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#7D8094]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('support-circle')}
                className="flex w-full items-center justify-between rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] px-3.5 py-2.5 text-left transition hover:bg-[#FFF9E6]"
              >
                <span className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-[#4E745E]" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-[#303344]">
                      Support Circle ({prototypeData.supportCircle.length})
                    </span>
                    <span className="block text-[11px] text-[#5C6073]">
                      Trusted friends &amp; personal contacts
                    </span>
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#7D8094]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('trust-receipt')}
                className="flex w-full items-center justify-between rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] px-3.5 py-2.5 text-left transition hover:bg-[#EBE6F8]/50"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-[#303344]">
                      Trust Receipt ({activePassportsCount} active)
                    </span>
                    <span className="block text-[11px] text-[#5C6073]">
                      Inspect shared summaries or revoke access
                    </span>
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#7D8094]" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
