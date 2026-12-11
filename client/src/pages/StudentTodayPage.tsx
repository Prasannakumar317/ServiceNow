import { useEffect, useRef, useState } from 'react';
import { Lock, Send, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { CheckInCard } from '../components/CheckInCard';
import { StatusBadge } from '../components/StatusBadge';
import {
  clearCrisisPlan,
  fetchMyTrustReceipts,
  fetchStudentTimeline,
  fetchUrgentHelpOverview,
  saveCrisisPlan,
} from '../lib/api';
import {
  type LocalLlmStatus,
  probeLocalLlm,
  streamLocalLlmReply,
} from '../lib/localLlm';
import { type ExtractedSignals, signalExtractor } from '../lib/signalExtractor';
import type {
  ChatMessage,
  CrisisPlan,
  SessionInfo,
  TimelineResponse,
  TrustReceipt,
} from '../types';

interface StudentTodayPageProps {
  session: SessionInfo;
  selectedDay: number;
  onOpenCareCard: (timeline: TimelineResponse) => void;
  onOpenTrustReceipt: () => void;
  onOpenUrgentHelp: () => void;
}

const STARTER_PROMPTS = [
  'I keep switching between assignments.',
  'How do I study effectively for two exams at once?',
  'Who can see what I write here?',
];

export function StudentTodayPage({
  session,
  selectedDay,
  onOpenCareCard,
  onOpenTrustReceipt,
  onOpenUrgentHelp,
}: StudentTodayPageProps) {
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [receipts, setReceipts] = useState<TrustReceipt[]>([]);
  const [crisisPlan, setCrisisPlan] = useState<CrisisPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // In-memory only chat state (never persisted to storage or sent to PulseBridge server)
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastExtracted, setLastExtracted] = useState<ExtractedSignals | null>(null);
  const [draftInput, setDraftInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [liveReplyAnnouncement, setLiveReplyAnnouncement] = useState('');

  // Local on-device Ollama status & user toggle (auto-enabled when local Ollama is running)
  const [llmStatus, setLlmStatus] = useState<LocalLlmStatus>({
    available: false,
    baseUrl: 'http://localhost:11434',
    model: 'llama3.2:latest',
  });
  const [useLocalLlm, setUseLocalLlm] = useState(true);

  // Local dismissal state for the current day's check-in card
  const [dismissedDays, setDismissedDays] = useState<Record<number, 'not_me' | 'not_now'>>({});

  // Calm-state Ulysses Contract editor state
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planAction, setPlanAction] = useState(
    'Notify my campus care coordinator for a wellness check'
  );
  const [planRecipient, setPlanRecipient] = useState('Campus Care Coordinator (Demo)');
  const [planNotes, setPlanNotes] = useState('Prefer message or quiet check-in first.');
  const [planStatusMsg, setPlanStatusMsg] = useState<string | null>(null);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Detect optional on-device Ollama server once on mount
  useEffect(() => {
    let active = true;
    probeLocalLlm().then((status) => {
      if (active) setLlmStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  // Clear in-memory conversation whenever student session changes
  useEffect(() => {
    setMessages([]);
    setLastExtracted(null);
    setDraftInput('');
    setIsGenerating(false);
    setDismissedDays({});
    setLiveReplyAnnouncement('');
  }, [session.user_id, session.token]);

  // Auto-scroll chat container to newest message
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      fetchStudentTimeline(selectedDay),
      fetchMyTrustReceipts(),
      fetchUrgentHelpOverview(),
    ])
      .then(([tl, rec, urgent]) => {
        if (!active) return;
        setTimeline(tl);
        setReceipts(rec);
        setCrisisPlan(urgent.crisis_plan);
        if (urgent.crisis_plan) {
          setPlanAction(urgent.crisis_plan.authorized_action);
          setPlanRecipient(urgent.crisis_plan.authorized_recipient);
          setPlanNotes(urgent.crisis_plan.notes);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load today view.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDay, session.user_id]);

  const firstName = session.display_name.split(' ')[0];
  const activeModeLabel =
    llmStatus.available && useLocalLlm
      ? `Local LLM mode (${llmStatus.model} on-device)`
      : 'Local deterministic mode (on-device)';

  const submitReflection = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isGenerating) return;

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const studentMsg: ChatMessage = {
      id: `m-stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'student',
      text: trimmed,
      timestamp: nowLabel,
    };

    // Always run deterministic local signalExtractor first for privacy-preserving signals,
    // scripted demo match, and Tier 3 safety guardrails.
    const extracted = signalExtractor(trimmed, messages);
    setLastExtracted(extracted.signals);
    setDraftInput('');

    if (extracted.urgent) {
      const botMsg: ChatMessage = {
        id: `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'pulsebridge',
        text: extracted.reply,
        timestamp: nowLabel,
      };
      setMessages((prev) => [...prev, studentMsg, botMsg]);
      setLiveReplyAnnouncement(`PulseBridge replied: ${extracted.reply}`);
      onOpenUrgentHelp();
      return;
    }

    // Use exact deterministic reply for scripted demo line or when deterministic-only is active
    if (extracted.deterministicOverride || !llmStatus.available || !useLocalLlm) {
      const botMsg: ChatMessage = {
        id: `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'pulsebridge',
        text: extracted.reply,
        timestamp: nowLabel,
      };
      setMessages((prev) => [...prev, studentMsg, botMsg]);
      setLiveReplyAnnouncement(`PulseBridge replied: ${extracted.reply}`);
      return;
    }

    // Dynamic on-device LLM streaming via localhost Ollama (never touches PulseBridge backend)
    const botMsgId = `m-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const placeholderBotMsg: ChatMessage = {
      id: botMsgId,
      sender: 'pulsebridge',
      text: 'Thinking locally…',
      timestamp: nowLabel,
    };
    const priorHistory = [...messages];
    setMessages((prev) => [...prev, studentMsg, placeholderBotMsg]);
    setIsGenerating(true);

    try {
      const finalReply = await streamLocalLlmReply({
        baseUrl: llmStatus.baseUrl,
        model: llmStatus.model,
        userMessage: trimmed,
        history: priorHistory,
        studentFirstName: firstName,
        selectedDay,
        onPartialReply: (partial) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === botMsgId ? { ...m, text: partial } : m))
          );
        },
      });

      const resolved = finalReply || extracted.reply;
      setMessages((prev) =>
        prev.map((m) => (m.id === botMsgId ? { ...m, text: resolved } : m))
      );
      setLiveReplyAnnouncement(`PulseBridge replied: ${resolved}`);
    } catch {
      // Seamless fallback to deterministic local answer if local Ollama stops
      setMessages((prev) =>
        prev.map((m) => (m.id === botMsgId ? { ...m, text: extracted.reply } : m))
      );
      setLiveReplyAnnouncement(`PulseBridge replied: ${extracted.reply}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    void submitReflection(draftInput);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const saved = await saveCrisisPlan({
        enabled: true,
        authorized_action: planAction,
        authorized_recipient: planRecipient,
        notes: planNotes,
      });
      setCrisisPlan(saved);
      setShowPlanForm(false);
      setPlanStatusMsg('Calm-state safety plan saved.');
    } catch (err) {
      setPlanStatusMsg(err instanceof Error ? err.message : 'Failed to save plan.');
    }
  };

  const handleSkipOrClearPlan = async () => {
    try {
      await clearCrisisPlan();
      setCrisisPlan(null);
      setShowPlanForm(false);
      setPlanStatusMsg('Safety plan skipped. You can add one anytime during calm state.');
    } catch {
      setShowPlanForm(false);
    }
  };

  const latestReceipt = receipts[0] ?? null;
  const currentTier = timeline?.current_day.tier ?? 1;
  const dismissal = dismissedDays[selectedDay];

  return (
    <div className="space-y-6">
      {/* Page Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[#554D5B]">
            Day {selectedDay} of 7
          </p>
          <h1 className="font-student-display mt-1 text-3xl sm:text-4xl text-[#19151D]">
            Good morning, {firstName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {timeline && (
            <StatusBadge status={currentTier === 2 ? 'Tier 2' : 'Tier 1 check-in'} />
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E0D8E6] bg-white px-3 py-1 text-xs text-[#554D5B]">
            <Sparkles className="h-3.5 w-3.5 text-[#61289E]" aria-hidden="true" />
            <span>{activeModeLabel}</span>
          </span>
        </div>
      </div>

      {/* Live Appointment / Share Status Banner if student already shared a Care Card */}
      {latestReceipt && (
        <section
          aria-label="Recent Care Card status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E0D8E6] bg-[#F2ECFB] p-4 shadow-xs"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[#19151D]">
                {latestReceipt.is_active
                  ? 'Active Care Card shared'
                  : 'Shared Care Card access ended'}
              </span>
              {!latestReceipt.is_active && <StatusBadge status="Revoked" />}
            </div>
            {latestReceipt.appointments.length > 0 ? (
              <p className="text-sm text-[#19151D]">
                Confirmed slot: <strong>{latestReceipt.appointments[0].slot_label}</strong> with{' '}
                {latestReceipt.appointments[0].lane_label} ({latestReceipt.appointments[0].status})
              </p>
            ) : (
              <p className="text-xs text-[#554D5B]">
                {latestReceipt.grants.length} department
                {latestReceipt.grants.length === 1 ? '' : 's'} listed on your Trust Receipt.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenTrustReceipt}
            className="min-h-[44px] rounded-xl border border-[#E0D8E6] bg-white px-4 py-2 text-sm font-semibold text-[#61289E] hover:bg-white/80"
          >
            Open Trust Receipt
          </button>
        </section>
      )}

      {/* Private Reflection Chat */}
      <section
        aria-labelledby="chat-heading"
        className="rounded-2xl border border-[#E0D8E6] bg-white p-4 sm:p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E0D8E6] pb-3">
          <div>
            <h2 id="chat-heading" className="text-lg font-semibold text-[#19151D]">
              Chat with PulseBridge
            </h2>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#554D5B]">
              <Lock className="h-3.5 w-3.5 text-[#61289E]" aria-hidden="true" />
              <span>Only on this device — kept in tab memory and never sent to staff or servers</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {llmStatus.available && (
              <button
                type="button"
                onClick={() => setUseLocalLlm((v) => !v)}
                className="min-h-[44px] rounded-xl border border-[#E0D8E6] bg-[#F2ECFB]/70 px-3 py-1.5 text-xs font-semibold text-[#61289E] hover:bg-[#F2ECFB]"
              >
                {useLocalLlm ? 'Switch to Deterministic Only' : `Use Local LLM (${llmStatus.model})`}
              </button>
            )}

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setLastExtracted(null);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E0D8E6] bg-white px-3 py-1.5 text-xs font-medium text-[#554D5B] hover:bg-[#FCE8F2] hover:text-[#80244F]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear tab chat</span>
              </button>
            )}
          </div>
        </div>

        {/* Chronological Message Stream */}
        <div
          ref={chatScrollRef}
          className="mt-4 space-y-3 min-h-[200px] max-h-[420px] overflow-y-auto pr-1 scroll-smooth"
          aria-label="Private reflection messages"
        >
          {messages.length === 0 ? (
            <div className="space-y-3 rounded-xl border border-dashed border-[#E0D8E6] bg-white p-4">
              <p className="text-sm text-[#554D5B]">
                This space is private to this tab. Ask any question or reflect on your day —
                reloading or switching sessions clears this conversation.
              </p>
              <div className="flex flex-wrap gap-2" aria-label="Quick reflection prompts">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void submitReflection(prompt)}
                    className="min-h-[44px] rounded-xl border border-[#E0D8E6] bg-[#F2ECFB]/65 px-3 py-2 text-left text-xs font-medium text-[#19151D] hover:bg-[#F2ECFB]"
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isStudent = msg.sender === 'student';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-xs font-medium text-[#554D5B]">
                    <span>{isStudent ? 'You' : 'PulseBridge'}</span>
                    <span className="text-[11px] opacity-75">{msg.timestamp}</span>
                  </div>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isStudent
                        ? 'bg-[#61289E] text-white'
                        : 'bg-[#FCE8F2] text-[#19151D]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Visible Local On-Device Extraction Indicator */}
        {lastExtracted && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E0D8E6] bg-[#F2ECFB]/50 px-3 py-2 text-xs text-[#554D5B]">
            <span className="font-medium text-[#19151D]">
              On-device message signals (tab memory only):
            </span>
            <div className="flex flex-wrap gap-3">
              <span>Sleep: {lastExtracted.sleep_drift}/3</span>
              <span>Sentiment: {lastExtracted.sentiment}</span>
              <span>Withdrawal: {lastExtracted.withdrawal}/3</span>
              <span>Deadlines: {lastExtracted.deadline_pressure}/3</span>
            </div>
          </div>
        )}

        {/* Screen reader polite live region without moving keyboard focus */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveReplyAnnouncement}
        </div>

        {/* Composer */}
        <form onSubmit={handleSendMessage} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="reflection-composer" className="sr-only">
            Write a private reflection message or question
          </label>
          <input
            ref={inputRef}
            id="reflection-composer"
            type="text"
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            placeholder="Write a message or ask any question…"
            className="min-h-[44px] flex-1 rounded-xl border border-[#E0D8E6] bg-white px-4 py-2.5 text-base text-[#19151D] placeholder:text-[#554D5B]/70"
          />
          <button
            type="submit"
            disabled={!draftInput.trim() || isGenerating}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#61289E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4e1f81] disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{isGenerating ? 'Replying…' : 'Send'}</span>
          </button>
        </form>
      </section>

      {/* Loading / Error for Timeline */}
      {loading && (
        <div className="rounded-2xl border border-[#E0D8E6] bg-white p-4 text-sm text-[#554D5B]">
          Loading check-in signals…
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#80244F] bg-[#FCE8F2] p-4 text-sm text-[#19151D]"
        >
          {error}
        </div>
      )}

      {/* Day 5+ Tier 2 Inline Check-In Card */}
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

      {/* Dismissal Confirmation (no case created) */}
      {dismissal && (
        <div
          role="status"
          className="rounded-2xl border border-[#E0D8E6] bg-white p-4 text-sm text-[#554D5B]"
        >
          {dismissal === 'not_me'
            ? 'Noted — this check-in was dismissed. Your reflections remain private and no Care Card or case was created.'
            : 'Paused for now — your reflections remain private and no Care Card or case was created.'}
        </div>
      )}

      {/* Calm-state Ulysses Contract Onboarding / Management */}
      {timeline && currentTier === 1 && (
        <section
          aria-labelledby="calm-plan-heading"
          className="rounded-2xl border border-[#E0D8E6] bg-white p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#61289E]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Calm-state safety plan (optional)</span>
              </div>
              <h2 id="calm-plan-heading" className="mt-1 text-lg font-semibold text-[#19151D]">
                Ulysses Contract for urgent moments
              </h2>
              <p className="mt-1 text-sm text-[#554D5B]">
                While things feel steady ({timeline.current_day.day_label}, Tier 1), you can
                optionally pre-authorize one specific action and recipient if you ever open urgent
                help—or skip it.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPlanForm((v) => !v)}
              className="min-h-[44px] rounded-xl border border-[#E0D8E6] bg-[#F2ECFB] px-4 py-2 text-sm font-semibold text-[#61289E] hover:bg-[#e5dbf8]"
            >
              {crisisPlan ? 'Edit safety plan' : showPlanForm ? 'Close' : 'Set up or skip plan'}
            </button>
          </div>

          {crisisPlan && !showPlanForm && (
            <div className="mt-3 rounded-xl border border-[#E0D8E6] bg-[#F2ECFB]/60 p-3 text-sm text-[#19151D]">
              <p>
                <strong>Authorized action:</strong> {crisisPlan.authorized_action}
              </p>
              <p className="mt-0.5">
                <strong>Authorized recipient:</strong> {crisisPlan.authorized_recipient}
              </p>
            </div>
          )}

          {planStatusMsg && (
            <p role="status" className="mt-2 text-xs font-medium text-[#61289E]">
              {planStatusMsg}
            </p>
          )}

          {showPlanForm && (
            <form onSubmit={handleSavePlan} className="mt-4 space-y-3 border-t border-[#E0D8E6] pt-4">
              <div>
                <label
                  htmlFor="plan-action"
                  className="block text-sm font-medium text-[#19151D]"
                >
                  Pre-authorized action
                </label>
                <input
                  id="plan-action"
                  type="text"
                  required
                  value={planAction}
                  onChange={(e) => setPlanAction(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E0D8E6] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="plan-recipient"
                  className="block text-sm font-medium text-[#19151D]"
                >
                  Authorized recipient
                </label>
                <input
                  id="plan-recipient"
                  type="text"
                  required
                  value={planRecipient}
                  onChange={(e) => setPlanRecipient(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E0D8E6] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="plan-notes" className="block text-sm font-medium text-[#19151D]">
                  Preferences or notes (optional)
                </label>
                <textarea
                  id="plan-notes"
                  rows={2}
                  value={planNotes}
                  onChange={(e) => setPlanNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E0D8E6] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#61289E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4e1f81]"
                >
                  Save pre-authorized plan
                </button>
                <button
                  type="button"
                  onClick={handleSkipOrClearPlan}
                  className="min-h-[44px] rounded-xl border border-[#E0D8E6] bg-white px-4 py-2 text-sm font-medium text-[#554D5B] hover:bg-[#F2ECFB]"
                >
                  Skip / clear plan
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
