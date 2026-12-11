import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  LifeBuoy,
  Lock,
  MessageCircleHeart,
  Send,
  ShieldCheck,
  SmilePlus,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { CheckInCard } from '../components/CheckInCard';
import { SignalChart } from '../components/SignalChart';
import { StatusBadge } from '../components/StatusBadge';
import type { StudentTab } from '../components/StudentLayout';
import type {
  MoodLevel,
  SessionInfo,
  StudentPrototypeData,
  TimelineResponse,
  TrustReceipt,
} from '../types';

const MOOD_OPTIONS: Array<{ label: MoodLevel; emoji: string; tone: string }> = [
  { label: 'Very Low', emoji: '🫂', tone: 'bg-[#FCEBF3] border-[#942958]/35 text-[#942958]' },
  { label: 'Low', emoji: '🌧️', tone: 'bg-[#F1ECFE] border-[#6D48B5]/40 text-[#6D48B5]' },
  { label: 'Okay', emoji: '🌤️', tone: 'bg-[#E9F2FE] border-[#346CB0]/30 text-[#346CB0]' },
  { label: 'Good', emoji: '🌿', tone: 'bg-[#E7F7F1] border-[#27856B]/30 text-[#27856B]' },
  { label: 'Very Good', emoji: '✨', tone: 'bg-[#E7F7F1] border-[#27856B]/40 text-[#27856B]' },
];

interface StudentDashboardPageProps {
  session: SessionInfo;
  selectedDay: number;
  timeline: TimelineResponse | null;
  receipts: TrustReceipt[];
  prototypeData: StudentPrototypeData;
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
  onChangeTodayMood,
  onQuickPromptToCompanion,
  onNavigateTab,
  onOpenCareCard,
}: StudentDashboardPageProps) {
  const [quickPrompt, setQuickPrompt] = useState('');
  const [dismissedDays, setDismissedDays] = useState<Record<number, 'not_me' | 'not_now'>>({});

  const firstName = session.display_name.split(' ')[0];
  const currentTier = timeline?.current_day.tier ?? 1;
  const dismissal = dismissedDays[selectedDay];

  const completedGoals = prototypeData.goals.filter((g) => g.completed).length;
  const totalGoals = prototypeData.goals.length || 1;
  const progressPct = Math.round((completedGoals / totalGoals) * 100);

  // Merge Trust Receipt appointments + local prototype appointments
  const receiptAppointments = receipts.flatMap((r) =>
    r.appointments.map((a) => ({
      id: a.case_id,
      laneLabel: a.lane_label,
      staffName: a.staff_name,
      slotLabel: a.slot_label,
      status: a.status,
    }))
  );
  const combinedAppointments = [
    ...receiptAppointments,
    ...prototypeData.appointments.filter(
      (a) => !receiptAppointments.some((ra) => ra.slotLabel === a.slotLabel)
    ),
  ];

  const handleQuickChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) {
      onNavigateTab('companion');
      return;
    }
    const text = quickPrompt.trim();
    setQuickPrompt('');
    onQuickPromptToCompanion(text);
  };

  return (
    <div className="animate-pb-in space-y-6">
      {/* 1. Welcome Message + Current Support Tier + Urgent Help CTA */}
      <section className="rounded-3xl border border-[#E2E6F3] bg-gradient-to-r from-[#F1ECFE]/85 via-white to-[#E7F7F1]/80 p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#6D48B5] shadow-2xs">
                Day {selectedDay} of 7
              </span>
              <StatusBadge status={currentTier === 2 ? 'Tier 2' : 'Tier 1 check-in'} />
            </div>
            <h1 className="font-student-display text-3xl sm:text-4xl text-[#1B1F2E]">
              Good morning, {firstName}
            </h1>
            <p className="max-w-2xl text-sm text-[#5A6278]">
              {currentTier === 2
                ? 'Your recent signals show two heavier days in a row. You are in full control of whether to check in, pause, or share a Care Card.'
                : 'Everything here stays private on your device unless you choose to approve a Care Card.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigateTab('urgent-help')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#942958]/40 bg-[#FCEBF3] px-4 py-2 text-sm font-semibold text-[#942958] transition hover:bg-[#f8d8e6]"
            >
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
              <span>Urgent Help</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCareCard(timeline ?? undefined)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#6D48B5] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#543496]"
            >
              <span>Share a Care Card</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Tier 2 Explainable Check-In Card (preserved from existing app) */}
      {timeline && currentTier === 2 && !dismissal && (
        <CheckInCard
          timeline={timeline}
          onReviewCareCard={() => onOpenCareCard(timeline)}
          onDismissNotMe={() =>
            setDismissedDays((prev) => ({ ...prev, [selectedDay]: 'not_me' }))
          }
          onDismissNotNow={() =>
            setDismissedDays((prev) => ({ ...prev, [selectedDay]: 'not_now' }))
          }
        />
      )}

      {dismissal && (
        <div
          role="status"
          className="rounded-2xl border border-[#E2E6F3] bg-white p-4 text-sm text-[#5A6278]"
        >
          {dismissal === 'not_me'
            ? 'Noted — this check-in was dismissed. Your reflections remain private and no Care Card or case was created.'
            : 'Paused for now — your reflections remain private and no Care Card or case was created.'}
        </div>
      )}

      {/* Top Grid: Today's Mood + Support Tier & Quick AI Companion Card */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* 2. Today's Mood + 3. Current Support Tier */}
        <section className="space-y-4 rounded-3xl border border-[#E2E6F3] bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F2FE] text-[#346CB0]">
                <SmilePlus className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1B1F2E]">Today&apos;s Mood</h2>
                <p className="text-xs text-[#5A6278]">Tap how you feel right now</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('mood')}
              className="text-xs font-semibold text-[#6D48B5] hover:underline"
            >
              Full tracker →
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((opt) => {
              const selected = prototypeData.todayMood === opt.label;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onChangeTodayMood(opt.label)}
                  aria-pressed={selected}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? `${opt.tone} ring-2 ring-[#6D48B5]/40`
                      : 'border-[#E2E6F3] bg-[#F6F8FC] text-[#5A6278] hover:bg-[#F1ECFE]/60 hover:text-[#1B1F2E]'
                  }`}
                >
                  <span>{opt.emoji}</span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Support Tier Summary */}
          <div className="rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#5A6278]">
                Current Support Tier
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  currentTier === 2
                    ? 'bg-[#FCEBF3] text-[#942958]'
                    : 'bg-[#E7F7F1] text-[#27856B]'
                }`}
              >
                {currentTier === 2 ? 'Tier 2 · Gentle Check-In' : 'Tier 1 · Self-Guided'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[#5A6278]">
              {timeline
                ? timeline.current_day.reason
                : 'Self-guided reflection mode active. Tier 3 Urgent Help is always one tap away.'}
            </p>
          </div>
        </section>

        {/* 4. AI Companion Card */}
        <section className="flex flex-col justify-between rounded-3xl border border-[#E2E6F3] bg-white p-5 shadow-xs lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1ECFE] text-[#6D48B5]">
                  <MessageCircleHeart className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#1B1F2E]">AI Companion</h2>
                  <p className="inline-flex items-center gap-1 text-xs text-[#5A6278]">
                    <Lock className="h-3 w-3 text-[#6D48B5]" aria-hidden="true" />
                    <span>Private on-device chat — never sent to staff</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigateTab('companion')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F1ECFE] px-3 py-1.5 text-xs font-semibold text-[#6D48B5] hover:bg-[#e6ddfc]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Full Chat</span>
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-[#E2E6F3] bg-gradient-to-br from-[#F1ECFE]/50 to-[#E9F2FE]/50 p-4">
              <p className="text-sm text-[#1B1F2E]">
                &ldquo;Want to talk through what&apos;s taking the most energy today, or plan one
                small step for your next deadline?&rdquo;
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  'I keep switching between assignments.',
                  'Help me plan a 20-minute focus block',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onQuickPromptToCompanion(prompt)}
                    className="rounded-xl border border-[#E2E6F3] bg-white px-3 py-1.5 text-xs font-medium text-[#1B1F2E] hover:bg-[#F1ECFE]"
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form onSubmit={handleQuickChatSubmit} className="mt-4 flex gap-2">
            <label htmlFor="dashboard-quick-chat" className="sr-only">
              Start a private reflection with PulseBridge AI Companion
            </label>
            <input
              id="dashboard-quick-chat"
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="Write a quick private thought…"
              className="min-h-[44px] flex-1 rounded-xl border border-[#E2E6F3] bg-[#F6F8FC] px-3.5 py-2 text-sm text-[#1B1F2E]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#6D48B5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#543496]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Chat</span>
            </button>
          </form>
        </section>
      </div>

      {/* Middle Row: 5. Weekly Mood & Signal Chart + 6. Personal Progress */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-[#E2E6F3] bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#1B1F2E]">Weekly Mood &amp; Signal Trend</h2>
              <p className="text-xs text-[#5A6278]">
                7-day wellbeing trajectory (private unless you grant trend access on a Care Card)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('mood')}
              className="text-xs font-semibold text-[#6D48B5] hover:underline"
            >
              Log mood →
            </button>
          </div>
          {timeline ? (
            <SignalChart visibleDays={timeline.visible_days} title="Weekly wellbeing signals" />
          ) : (
            <p className="py-8 text-center text-sm text-[#5A6278]">Loading 7-day trend…</p>
          )}
        </section>

        {/* 6. Personal Progress */}
        <section className="flex flex-col justify-between rounded-3xl border border-[#E2E6F3] bg-white p-5 shadow-xs lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F7F1] text-[#27856B]">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#1B1F2E]">Personal Progress</h2>
                  <p className="text-xs text-[#5A6278]">Small steady steps this week</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('progress')}
                className="text-xs font-semibold text-[#27856B] hover:underline"
              >
                View all →
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#1B1F2E]">
                <span>Weekly micro-goals</span>
                <span>
                  {completedGoals}/{totalGoals} ({progressPct}%)
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E2E6F3]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6D48B5] to-[#27856B] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F1ECFE]/70 p-3.5">
                <p className="text-xs text-[#5A6278]">Calm Toolkit</p>
                <p className="mt-0.5 text-xl font-bold text-[#6D48B5]">
                  {prototypeData.calmMinutesCompleted} min
                </p>
              </div>
              <div className="rounded-2xl bg-[#E7F7F1]/80 p-3.5">
                <p className="text-xs text-[#5A6278]">Mood Check-ins</p>
                <p className="mt-0.5 text-xl font-bold text-[#27856B]">
                  {prototypeData.moodHistory.length} days
                </p>
              </div>
            </div>

            <ul className="space-y-2">
              {prototypeData.goals.slice(0, 3).map((goal) => (
                <li
                  key={goal.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E6F3] bg-[#F6F8FC] px-3 py-2 text-xs"
                >
                  <span className={goal.completed ? 'line-through text-[#5A6278]' : 'text-[#1B1F2E] font-medium'}>
                    {goal.title}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      goal.completed ? 'bg-[#E7F7F1] text-[#27856B]' : 'bg-white text-[#5A6278]'
                    }`}
                  >
                    {goal.completed ? 'Done' : goal.category}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('toolkit')}
            className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#E2E6F3] bg-[#E7F7F1]/70 px-4 py-2 text-xs font-semibold text-[#27856B] hover:bg-[#E7F7F1]"
          >
            <span>Try a 2-minute Calm Toolkit reset</span>
          </button>
        </section>
      </div>

      {/* Bottom Row: 7. Support Circle + 8. Upcoming Appointments + Trust Receipt Link */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* 7. Support Circle */}
        <section className="rounded-3xl border border-[#E2E6F3] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F2FE] text-[#346CB0]">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1B1F2E]">Support Circle</h2>
                <p className="text-xs text-[#5A6278]">People you chose to keep close</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('support-circle')}
              className="rounded-xl border border-[#E2E6F3] px-3 py-1.5 text-xs font-semibold text-[#346CB0] hover:bg-[#E9F2FE]"
            >
              Manage
            </button>
          </div>

          {prototypeData.supportCircle.length > 0 ? (
            <div className="space-y-2">
              {prototypeData.supportCircle.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1B1F2E]">{c.name}</p>
                    <p className="text-xs text-[#5A6278]">
                      {c.relationship} · {c.contactInfo}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#E9F2FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#346CB0]">
                    Saved
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#E2E6F3] bg-[#F6F8FC] p-4 text-xs text-[#5A6278]">
              {prototypeData.noSupportCircleSelected
                ? 'You chose not to add a personal contact right now. Campus advisors and Peer Pods remain available anytime.'
                : 'No personal contacts added yet.'}
            </div>
          )}
        </section>

        {/* 8. Upcoming Appointments */}
        <section className="rounded-3xl border border-[#E2E6F3] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1ECFE] text-[#6D48B5]">
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1B1F2E]">Upcoming Appointments</h2>
                <p className="text-xs text-[#5A6278]">Consented check-ins &amp; scheduled slots</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('appointments')}
              className="rounded-xl border border-[#E2E6F3] px-3 py-1.5 text-xs font-semibold text-[#6D48B5] hover:bg-[#F1ECFE]"
            >
              View all
            </button>
          </div>

          {combinedAppointments.length > 0 ? (
            <div className="space-y-2">
              {combinedAppointments.slice(0, 2).map((appt) => (
                <div
                  key={appt.id}
                  className="rounded-2xl border border-[#6D48B5]/20 bg-[#F1ECFE]/60 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1B1F2E]">{appt.laneLabel}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#27856B]">
                      {appt.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#1B1F2E]">{appt.slotLabel}</p>
                  <p className="mt-0.5 text-xs text-[#5A6278]">With {appt.staffName}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#E2E6F3] bg-[#F6F8FC] p-4 text-xs text-[#5A6278]">
              No appointments booked yet. Share a Care Card or book a first-contact slot in
              Appointments.
            </div>
          )}

          {receipts.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigateTab('trust-receipt')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D48B5] hover:underline"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Trust Receipt &amp; Revoke Controls →</span>
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
