import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Pause, Play, RotateCcw, SmilePlus, Sparkles, TrendingUp, Wind } from 'lucide-react';
import type { StudentTab } from '../components/StudentLayout';

interface CalmToolkitPageProps {
  calmMinutesCompleted: number;
  toolkitSessionsCount: number;
  onCompleteExercise: (minutes: number) => void;
  onNavigateTab?: (tab: StudentTab) => void;
}

const GROUNDING_STEPS = [
  { count: '5', label: 'Things you can see around you' },
  { count: '4', label: 'Physical things you can touch' },
  { count: '3', label: 'Sounds you can hear right now' },
  { count: '2', label: 'Scents you notice' },
  { count: '1', label: 'Calming breath or kind thought for yourself' },
];

type BreathPhase = 'Inhale' | 'Hold' | 'Exhale';

export function CalmToolkitPage({
  calmMinutesCompleted,
  toolkitSessionsCount,
  onCompleteExercise,
  onNavigateTab,
}: CalmToolkitPageProps) {
  // 4-7-8 Breathing Timer
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<BreathPhase>('Inhale');
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cyclesDone, setCyclesDone] = useState(0);

  // Grounding checklist
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  // Ephemeral Brain Dump
  const [brainDump, setBrainDump] = useState('');
  const [releaseMsg, setReleaseMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        if (phase === 'Inhale') {
          setPhase('Hold');
          return 7;
        }
        if (phase === 'Hold') {
          setPhase('Exhale');
          return 8;
        }
        setPhase('Inhale');
        setCyclesDone((c) => c + 1);
        return 4;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, phase]);

  const handleResetBreathing = () => {
    setRunning(false);
    setPhase('Inhale');
    setSecondsLeft(4);
  };

  const handleLogSession = (minutes: number, label: string) => {
    onCompleteExercise(minutes);
    setReleaseMsg(`Logged +${minutes} calm minutes (${label}) to My Progress.`);
    window.setTimeout(() => setReleaseMsg(null), 3500);
  };

  const toggleGrounding = (count: string) => {
    setCheckedSteps((prev) => ({ ...prev, [count]: !prev[count] }));
  };

  const allGroundingDone = GROUNDING_STEPS.every((s) => checkedSteps[s.count]);

  return (
    <div className="animate-pb-in space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-student-display text-3xl text-[#303344]">Calm Toolkit</h1>
          <p className="mt-1 text-sm text-[#5C6073]">
            Short 2-minute resets for busy nights. Everything stays private on your device.
          </p>
        </div>

        <div className="rounded-full border border-[#F3E2A3] bg-[#FFF6D6] px-4 py-1.5 text-xs font-semibold text-[#7A6218]">
          {calmMinutesCompleted} calm min · {toolkitSessionsCount} sessions completed
        </div>
      </div>

      {onNavigateTab && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('mood')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#ECE8F5] bg-[#FAF9FD] px-3.5 py-1.5 text-xs font-medium text-[#6B54A8] hover:bg-[#EDE7FA]"
          >
            <SmilePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mood Tracker</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('progress')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#ECE8F5] bg-[#FAF9FD] px-3.5 py-1.5 text-xs font-medium text-[#6B54A8] hover:bg-[#EDE7FA]"
          >
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>My Progress</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('resources')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#ECE8F5] bg-[#FAF9FD] px-3.5 py-1.5 text-xs font-medium text-[#6B54A8] hover:bg-[#EDE7FA]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Resource Hub</span>
          </button>
        </div>
      )}

      {releaseMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#4E745E]/30 bg-[#EAF2EB] p-4 text-sm font-medium text-[#303344]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#4E745E]" aria-hidden="true" />
          <span>{releaseMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 4-7-8 Breathing Timer */}
        <section className="flex flex-col items-center justify-between rounded-3xl border border-[#EAE7F2] bg-white p-6 text-center shadow-xs">
          <div className="w-full text-left">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#7663A8]">
              <Wind className="h-4 w-4" aria-hidden="true" />
              <span>4-7-8 Guided Breathing</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-[#303344]">Slow down your nervous system</h2>
          </div>

          <div className="my-8 flex flex-col items-center">
            <div
              className={`flex h-44 w-44 flex-col items-center justify-center rounded-full border-4 transition-all duration-700 ${
                phase === 'Inhale'
                  ? 'scale-105 border-[#7663A8] bg-[#EBE6F8]'
                  : phase === 'Hold'
                    ? 'scale-105 border-[#5F7594] bg-[#FFF9E6]'
                    : 'scale-95 border-[#4E745E] bg-[#EAF2EB]'
              }`}
            >
              <span className="text-xs font-bold uppercase tracking-wider text-[#5C6073]">
                {phase}
              </span>
              <span className="mt-1 text-4xl font-bold text-[#303344]">{secondsLeft}s</span>
            </div>
            <p className="mt-4 text-xs text-[#5C6073]">Cycles completed: {cyclesDone}</p>
          </div>

          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#655296]"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Start Breathing</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetBreathing}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#EAE7F2] bg-white px-4 py-2 text-sm font-medium text-[#5C6073] hover:bg-[#EBE6F8]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => handleLogSession(2, '4-7-8 Breathing')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#EAF2EB] px-4 py-2 text-xs font-semibold text-[#4E745E] hover:bg-[#DCE9DF]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mark 2 min done</span>
            </button>
          </div>
        </section>

        {/* 5-4-3-2-1 Grounding & Brain Dump */}
        <div className="space-y-6">
          <section className="rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#303344]">5-4-3-2-1 Grounding Checklist</h2>
              <p className="text-xs text-[#5C6073]">
                Tap each sense gently to bring attention back to the room.
              </p>
            </div>

            <div className="space-y-2">
              {GROUNDING_STEPS.map((step) => {
                const done = Boolean(checkedSteps[step.count]);
                return (
                  <button
                    key={step.count}
                    type="button"
                    onClick={() => toggleGrounding(step.count)}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl border px-4 py-2.5 text-left text-sm transition ${
                      done
                        ? 'border-[#4E745E]/40 bg-[#EAF2EB] text-[#303344]'
                        : 'border-[#EAE7F2] bg-[#FAF9F6] text-[#303344] hover:bg-[#EBE6F8]/60'
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[#7663A8]">
                      {step.count}
                    </span>
                    <span className={done ? 'line-through text-[#5C6073]' : 'font-medium'}>
                      {step.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {allGroundingDone && (
              <button
                type="button"
                onClick={() => {
                  setCheckedSteps({});
                  handleLogSession(3, '5-4-3-2-1 Grounding');
                }}
                className="min-h-[42px] w-full rounded-xl bg-[#4E745E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3F614D]"
              >
                Complete Grounding &amp; Log +3 Min
              </button>
            )}
          </section>

          <section className="rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#303344]">Ephemeral Brain Dump</h2>
            <p className="text-xs text-[#5C6073]">
              Type whatever is swirling in your head—nothing here is saved anywhere. Click
              &ldquo;Release &amp; Clear&rdquo; when ready.
            </p>
            <textarea
              rows={3}
              value={brainDump}
              onChange={(e) => setBrainDump(e.target.value)}
              placeholder="Write freely without editing…"
              className="w-full rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-3 text-sm text-[#303344]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setBrainDump('');
                  handleLogSession(2, 'Brain Dump Release');
                }}
                className="min-h-[42px] rounded-xl border border-[#EAE7F2] bg-[#EBE6F8] px-4 py-2 text-xs font-semibold text-[#7663A8] hover:bg-[#E0D8F4]"
              >
                Release &amp; Clear
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
