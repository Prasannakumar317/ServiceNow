import { useState } from 'react';
import { CheckCircle2, Moon, Plus, SmilePlus } from 'lucide-react';
import { SignalChart } from '../components/SignalChart';
import type {
  ConcentrationLevel,
  MoodEntry,
  MoodLevel,
  StressLevel,
  TimelineResponse,
} from '../types';

const MOOD_CHOICES: Array<{ level: MoodLevel; emoji: string; tone: string }> = [
  { level: 'Very Low', emoji: '🫂', tone: 'border-[#A34B69] bg-[#FBEFF3] text-[#A34B69]' },
  { level: 'Low', emoji: '🌧️', tone: 'border-[#7663A8] bg-[#EBE6F8] text-[#7663A8]' },
  { level: 'Okay', emoji: '🌤️', tone: 'border-[#5F7594] bg-[#FFF9E6] text-[#5F7594]' },
  { level: 'Good', emoji: '🌿', tone: 'border-[#4E745E] bg-[#EAF2EB] text-[#4E745E]' },
  { level: 'Very Good', emoji: '✨', tone: 'border-[#4E745E] bg-[#EAF2EB] text-[#4E745E]' },
];

const STRESS_CHOICES: StressLevel[] = ['Low', 'Moderate', 'High', 'Very High'];
const CONCENTRATION_CHOICES: ConcentrationLevel[] = ['Scattered', 'Fair', 'Steady', 'Focused'];
const ROUTINE_CHOICES = [
  'Ate regular meals',
  'Moved / walked',
  'Got sunlight',
  'Kept sleep schedule',
  'Took screen break',
  'Talked with someone',
];

interface MoodTrackerPageProps {
  todayMood: MoodLevel;
  moodHistory: MoodEntry[];
  timeline: TimelineResponse | null;
  onLogMood: (entry: Omit<MoodEntry, 'id'>) => void;
}

export function MoodTrackerPage({
  todayMood,
  moodHistory,
  timeline,
  onLogMood,
}: MoodTrackerPageProps) {
  const [mood, setMood] = useState<MoodLevel>(todayMood);
  const [stressLevel, setStressLevel] = useState<StressLevel | undefined>('Moderate');
  const [sleepHours, setSleepHours] = useState<number>(7);
  const [includeSleep, setIncludeSleep] = useState(true);
  const [concentration, setConcentration] = useState<ConcentrationLevel | undefined>('Fair');
  const [routine, setRoutine] = useState<string[]>(['Ate regular meals']);
  const [note, setNote] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  const toggleRoutine = (item: string) => {
    setRoutine((prev) =>
      prev.includes(item) ? prev.filter((r) => r !== item) : [...prev, item]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const energyMap: Record<MoodLevel, number> = {
      'Very Low': 1,
      Low: 2,
      Okay: 3,
      Good: 4,
      'Very Good': 5,
    };

    onLogMood({
      dateLabel: `Dec 12 · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      isoDate: '2026-12-12',
      mood,
      energy: energyMap[mood],
      sleepHours: includeSleep ? sleepHours : 7,
      stressLevel,
      concentration,
      routine,
      tags: [
        ...(stressLevel ? [`Stress: ${stressLevel}`] : []),
        ...(concentration ? [`Focus: ${concentration}`] : []),
      ],
      note:
        note.trim() ||
        `Checked in as ${mood}${stressLevel ? ` · Stress ${stressLevel}` : ''}.`,
    });
    setNote('');
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="animate-pb-in space-y-6">
      <div>
        <h1 className="font-student-display text-3xl text-[#303344]">Mood Tracker</h1>
        <p className="mt-1 text-sm text-[#5C6073]">
          Daily mood check-in saved privately in your browser. Optional details help you spot
          patterns.
        </p>
      </div>

      {savedBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#4E745E]/30 bg-[#EAF2EB] p-4 text-sm font-medium text-[#303344]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#4E745E]" aria-hidden="true" />
          <span>Mood check-in saved locally and reflected on your Dashboard.</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Daily Check-In Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs lg:col-span-6"
        >
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBE6F8] text-[#7663A8]">
              <SmilePlus className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#303344]">Daily Mood Check-In</h2>
              <p className="text-xs text-[#5C6073]">Required: pick your mood · Everything else is optional</p>
            </div>
          </div>

          {/* 5 Mood Levels */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
              Mood today
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {MOOD_CHOICES.map((c) => {
                const selected = mood === c.level;
                return (
                  <button
                    key={c.level}
                    type="button"
                    onClick={() => setMood(c.level)}
                    aria-pressed={selected}
                    className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border px-2 py-2 text-xs font-semibold transition ${
                      selected
                        ? `${c.tone} ring-2 ring-[#7663A8]/30`
                        : 'border-[#EAE7F2] bg-[#FAF9F6] text-[#5C6073] hover:text-[#303344]'
                    }`}
                  >
                    <span className="text-base">{c.emoji}</span>
                    <span className="mt-0.5">{c.level}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Stress */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                Stress level (optional)
              </span>
              {stressLevel && (
                <button
                  type="button"
                  onClick={() => setStressLevel(undefined)}
                  className="text-[11px] font-medium text-[#5C6073] hover:underline"
                >
                  Skip
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {STRESS_CHOICES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStressLevel(s)}
                  aria-pressed={stressLevel === s}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    stressLevel === s
                      ? 'border-[#7663A8] bg-[#EBE6F8] text-[#7663A8]'
                      : 'border-[#EAE7F2] bg-white text-[#5C6073]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Sleep */}
          <div className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-3.5">
            <div className="flex items-center justify-between">
              <label htmlFor="mood-sleep-range" className="text-xs font-semibold text-[#303344]">
                Sleep last night (optional): {includeSleep ? `${sleepHours} hours` : 'Skipped'}
              </label>
              <button
                type="button"
                onClick={() => setIncludeSleep((v) => !v)}
                className="text-[11px] font-semibold text-[#5F7594] hover:underline"
              >
                {includeSleep ? 'Skip sleep' : 'Add sleep'}
              </button>
            </div>
            {includeSleep && (
              <input
                id="mood-sleep-range"
                type="range"
                min={3}
                max={10}
                step={0.5}
                value={sleepHours}
                onChange={(e) => setSleepHours(Number(e.target.value))}
                className="mt-2 w-full accent-[#5F7594]"
              />
            )}
          </div>

          {/* Optional Concentration */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                Concentration (optional)
              </span>
              {concentration && (
                <button
                  type="button"
                  onClick={() => setConcentration(undefined)}
                  className="text-[11px] font-medium text-[#5C6073] hover:underline"
                >
                  Skip
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {CONCENTRATION_CHOICES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setConcentration(c)}
                  aria-pressed={concentration === c}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    concentration === c
                      ? 'border-[#5F7594] bg-[#FFF9E6] text-[#5F7594]'
                      : 'border-[#EAE7F2] bg-white text-[#5C6073]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Daily Routine */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
              Daily routine (optional)
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ROUTINE_CHOICES.map((item) => {
                const active = routine.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleRoutine(item)}
                    aria-pressed={active}
                    className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-[#4E745E] bg-[#EAF2EB] text-[#4E745E]'
                        : 'border-[#EAE7F2] bg-white text-[#5C6073] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    {active ? `✓ ${item}` : item}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="mood-note" className="block text-xs font-semibold text-[#303344]">
              Private note (optional)
            </label>
            <textarea
              id="mood-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything you want to remember about today…"
              className="mt-1 w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9F6] p-3 text-sm text-[#303344]"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#7663A8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#655296]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Save Daily Check-In</span>
          </button>
        </form>

        {/* Right Column: History & 7-Day Signals */}
        <div className="space-y-5 lg:col-span-6">
          <section className="rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#303344]">
              Saved Check-Ins ({moodHistory.length})
            </h2>
            <div className="space-y-2.5 max-h-[390px] overflow-y-auto pr-1">
              {[...moodHistory].reverse().map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-3.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#EBE6F8] px-2.5 py-0.5 text-xs font-semibold text-[#7663A8]">
                        {entry.mood}
                      </span>
                      <span className="text-xs font-semibold text-[#303344]">{entry.dateLabel}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-[#5C6073]">
                      <Moon className="h-3.5 w-3.5 text-[#5F7594]" aria-hidden="true" />
                      {entry.sleepHours}h
                      {entry.stressLevel ? ` · Stress: ${entry.stressLevel}` : ''}
                      {entry.concentration ? ` · ${entry.concentration}` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-[#303344]">{entry.note}</p>
                  {entry.routine && entry.routine.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {entry.routine.map((r) => (
                        <span
                          key={r}
                          className="rounded-full bg-[#EAF2EB] px-2 py-0.5 text-[10px] font-medium text-[#4E745E]"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          {timeline && (
            <section className="rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs">
              <SignalChart visibleDays={timeline.visible_days} title="7-Day Signal & Strain Trend" />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
