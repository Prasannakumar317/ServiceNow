import { useEffect, useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw, Sparkles, Wind } from 'lucide-react';

interface CalmToolkitPageProps {
  calmMinutesCompleted: number;
  toolkitSessionsCount: number;
  onCompleteExercise: (minutes: number) => void;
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
          <h1 className="font-student-display text-3xl text-[#1B1F2E]">Calm Toolkit</h1>
          <p className="mt-1 text-sm text-[#5A6278]">
            Short 2-minute resets for busy nights. Everything stays private on your device.
          </p>
        </div>

        <div className="rounded-full bg-[#E7F7F1] px-4 py-1.5 text-xs font-semibold text-[#27856B]">
          {calmMinutesCompleted} calm min · {toolkitSessionsCount} sessions completed
        </div>
      </div>

      {releaseMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#27856B]/30 bg-[#E7F7F1] p-4 text-sm font-medium text-[#1B1F2E]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#27856B]" aria-hidden="true" />
          <span>{releaseMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 4-7-8 Breathing Timer */}
        <section className="flex flex-col items-center justify-between rounded-3xl border border-[#E2E6F3] bg-white p-6 text-center shadow-xs">
          <div className="w-full text-left">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#6D48B5]">
              <Wind className="h-4 w-4" aria-hidden="true" />
              <span>4-7-8 Guided Breathing</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-[#1B1F2E]">Slow down your nervous system</h2>
          </div>

          <div className="my-8 flex flex-col items-center">
            <div
              className={`flex h-44 w-44 flex-col items-center justify-center rounded-full border-4 transition-all duration-700 ${
                phase === 'Inhale'
                  ? 'scale-105 border-[#6D48B5] bg-[#F1ECFE]'
                  : phase === 'Hold'
                    ? 'scale-105 border-[#346CB0] bg-[#E9F2FE]'
                    : 'scale-95 border-[#27856B] bg-[#E7F7F1]'
              }`}
            >
              <span className="text-xs font-bold uppercase tracking-wider text-[#5A6278]">
                {phase}
              </span>
              <span className="mt-1 text-4xl font-bold text-[#1B1F2E]">{secondsLeft}s</span>
            </div>
            <p className="mt-4 text-xs text-[#5A6278]">Cycles completed: {cyclesDone}</p>
          </div>

          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#6D48B5] px-5 py-2 text-sm font-semibold text-white hover:bg-[#543496]"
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E6F3] bg-white px-4 py-2 text-sm font-medium text-[#5A6278] hover:bg-[#F1ECFE]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={() => handleLogSession(2, '4-7-8 Breathing')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#E7F7F1] px-4 py-2 text-xs font-semibold text-[#27856B] hover:bg-[#d5f2e7]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mark 2 min done</span>
            </button>
          </div>
        </section>

        {/* 5-4-3-2-1 Grounding & Brain Dump */}
        <div className="space-y-6">
          <section className="rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#1B1F2E]">5-4-3-2-1 Grounding Checklist</h2>
              <p className="text-xs text-[#5A6278]">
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
                        ? 'border-[#27856B]/40 bg-[#E7F7F1] text-[#1B1F2E]'
                        : 'border-[#E2E6F3] bg-[#F6F8FC] text-[#1B1F2E] hover:bg-[#F1ECFE]/60'
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[#6D48B5]">
                      {step.count}
                    </span>
                    <span className={done ? 'line-through text-[#5A6278]' : 'font-medium'}>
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
                className="min-h-[42px] w-full rounded-xl bg-[#27856B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f6d57]"
              >
                Complete Grounding &amp; Log +3 Min
              </button>
            )}
          </section>

          <section className="rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#1B1F2E]">Ephemeral Brain Dump</h2>
            <p className="text-xs text-[#5A6278]">
              Type whatever is swirling in your head—nothing here is saved anywhere. Click
              &ldquo;Release &amp; Clear&rdquo; when ready.
            </p>
            <textarea
              rows={3}
              value={brainDump}
              onChange={(e) => setBrainDump(e.target.value)}
              placeholder="Write freely without editing…"
              className="w-full rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-3 text-sm text-[#1B1F2E]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setBrainDump('');
                  handleLogSession(2, 'Brain Dump Release');
                }}
                className="min-h-[42px] rounded-xl border border-[#E2E6F3] bg-[#F1ECFE] px-4 py-2 text-xs font-semibold text-[#6D48B5] hover:bg-[#e5dcfa]"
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
