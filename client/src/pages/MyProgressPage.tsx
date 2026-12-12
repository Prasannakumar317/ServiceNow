import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Calendar,
  CheckCircle2,
  Circle,
  Heart,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { MoodLevel, ProgressGoal, StressLevel, StudentPrototypeData } from '../types';

const MOOD_TO_SCORE: Record<MoodLevel, number> = {
  'Very Low': 1,
  Low: 2,
  Okay: 3,
  Good: 4,
  'Very Good': 5,
};

const STRESS_TO_SCORE: Record<StressLevel, number> = {
  Low: 1,
  Moderate: 2,
  High: 3,
  'Very High': 4,
};

interface SampleDayPoint {
  isoDate: string;
  shortDate: string;
  dayNum: number;
  monthLabel: string;
  mood: MoodLevel;
  moodScore: number;
  stress: StressLevel;
  stressScore: number;
  sleepHours: number;
  note: string;
}

const SAMPLE_30_DAYS: SampleDayPoint[] = [
  { isoDate: '2026-11-13', shortDate: 'Nov 13', dayNum: 13, monthLabel: 'Nov', mood: 'Good', moodScore: 4, stress: 'Low', stressScore: 1, sleepHours: 7.5, note: 'Settled into mid-semester study rhythm.' },
  { isoDate: '2026-11-14', shortDate: 'Nov 14', dayNum: 14, monthLabel: 'Nov', mood: 'Very Good', moodScore: 5, stress: 'Low', stressScore: 1, sleepHours: 8.0, note: 'Relaxed Saturday coffee & walk with friends.' },
  { isoDate: '2026-11-15', shortDate: 'Nov 15', dayNum: 15, monthLabel: 'Nov', mood: 'Good', moodScore: 4, stress: 'Low', stressScore: 1, sleepHours: 7.5, note: 'Prepped lab notes calmly ahead of Monday.' },
  { isoDate: '2026-11-16', shortDate: 'Nov 16', dayNum: 16, monthLabel: 'Nov', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 6.5, note: 'Long lecture day, slightly tired by evening.' },
  { isoDate: '2026-11-17', shortDate: 'Nov 17', dayNum: 17, monthLabel: 'Nov', mood: 'Good', moodScore: 4, stress: 'Moderate', stressScore: 2, sleepHours: 7.0, note: 'Finished group project milestone on time.' },
  { isoDate: '2026-11-18', shortDate: 'Nov 18', dayNum: 18, monthLabel: 'Nov', mood: 'Good', moodScore: 4, stress: 'Low', stressScore: 1, sleepHours: 7.5, note: 'Evening walk helped reset focus.' },
  { isoDate: '2026-11-19', shortDate: 'Nov 19', dayNum: 19, monthLabel: 'Nov', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 6.5, note: 'Quiz prep felt manageable with breaks.' },
  { isoDate: '2026-11-20', shortDate: 'Nov 20', dayNum: 20, monthLabel: 'Nov', mood: 'Low', moodScore: 2, stress: 'High', stressScore: 3, sleepHours: 5.5, note: 'Two overlapping lab reports felt overwhelming.' },
  { isoDate: '2026-11-21', shortDate: 'Nov 21', dayNum: 21, monthLabel: 'Nov', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 7.0, note: 'Caught up on rest over the weekend.' },
  { isoDate: '2026-11-22', shortDate: 'Nov 22', dayNum: 22, monthLabel: 'Nov', mood: 'Good', moodScore: 4, stress: 'Low', stressScore: 1, sleepHours: 8.0, note: 'Quiet Sunday reset and meal prep.' },
  { isoDate: '2026-11-23', shortDate: 'Nov 23', dayNum: 23, monthLabel: 'Nov', mood: 'Good', moodScore: 4, stress: 'Moderate', stressScore: 2, sleepHours: 7.0, note: 'Productive morning library session.' },
  { isoDate: '2026-11-24', shortDate: 'Nov 24', dayNum: 24, monthLabel: 'Nov', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 6.5, note: 'Feeling slightly stretched with reading load.' },
  { isoDate: '2026-11-25', shortDate: 'Nov 25', dayNum: 25, monthLabel: 'Nov', mood: 'Very Good', moodScore: 5, stress: 'Low', stressScore: 1, sleepHours: 7.5, note: 'Submitted essay early and called family.' },
  { isoDate: '2026-11-26', shortDate: 'Nov 26', dayNum: 26, monthLabel: 'Nov', mood: 'Good', moodScore: 4, stress: 'Low', stressScore: 1, sleepHours: 8.0, note: 'Restful day off from screens.' },
  { isoDate: '2026-11-27', shortDate: 'Nov 27', dayNum: 27, monthLabel: 'Nov', mood: 'Good', moodScore: 4, stress: 'Low', stressScore: 1, sleepHours: 7.5, note: 'Good energy and calm pacing.' },
  { isoDate: '2026-11-28', shortDate: 'Nov 28', dayNum: 28, monthLabel: 'Nov', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 7.0, note: 'Started organizing final exam calendar.' },
  { isoDate: '2026-11-29', shortDate: 'Nov 29', dayNum: 29, monthLabel: 'Nov', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 6.5, note: 'Bit anxious seeing all December dates.' },
  { isoDate: '2026-11-30', shortDate: 'Nov 30', dayNum: 30, monthLabel: 'Nov', mood: 'Low', moodScore: 2, stress: 'High', stressScore: 3, sleepHours: 5.5, note: 'Late night debugging assignment.' },
  { isoDate: '2026-12-01', shortDate: 'Dec 01', dayNum: 1, monthLabel: 'Dec', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 6.5, note: 'Used 4-7-8 breathing before bed.' },
  { isoDate: '2026-12-02', shortDate: 'Dec 02', dayNum: 2, monthLabel: 'Dec', mood: 'Good', moodScore: 4, stress: 'Moderate', stressScore: 2, sleepHours: 7.0, note: 'Study session with Riya helped clarify notes.' },
  { isoDate: '2026-12-03', shortDate: 'Dec 03', dayNum: 3, monthLabel: 'Dec', mood: 'Good', moodScore: 4, stress: 'Low', stressScore: 1, sleepHours: 7.5, note: 'Steady energy and finished weekly problem set.' },
  { isoDate: '2026-12-04', shortDate: 'Dec 04', dayNum: 4, monthLabel: 'Dec', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 6.5, note: 'Busy lab afternoon, took a short walk.' },
  { isoDate: '2026-12-05', shortDate: 'Dec 05', dayNum: 5, monthLabel: 'Dec', mood: 'Low', moodScore: 2, stress: 'High', stressScore: 3, sleepHours: 5.5, note: 'Tough day balancing revision and part-time shift.' },
  { isoDate: '2026-12-06', shortDate: 'Dec 06', dayNum: 6, monthLabel: 'Dec', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 7.0, note: 'Slept better and planned realistic study blocks.' },
  { isoDate: '2026-12-07', shortDate: 'Dec 07', dayNum: 7, monthLabel: 'Dec', mood: 'Good', moodScore: 4, stress: 'Moderate', stressScore: 2, sleepHours: 7.5, note: 'Completed practice quiz calmly.' },
  { isoDate: '2026-12-08', shortDate: 'Dec 08', dayNum: 8, monthLabel: 'Dec', mood: 'Good', moodScore: 4, stress: 'Low', stressScore: 1, sleepHours: 7.5, note: 'Good start to the week and caught up on reading.' },
  { isoDate: '2026-12-09', shortDate: 'Dec 09', dayNum: 9, monthLabel: 'Dec', mood: 'Good', moodScore: 4, stress: 'Moderate', stressScore: 2, sleepHours: 7.0, note: 'Two lab deadlines posted, manageable so far.' },
  { isoDate: '2026-12-10', shortDate: 'Dec 10', dayNum: 10, monthLabel: 'Dec', mood: 'Okay', moodScore: 3, stress: 'Moderate', stressScore: 2, sleepHours: 6.0, note: 'Stayed up past 1 AM finishing problem set.' },
  { isoDate: '2026-12-11', shortDate: 'Dec 11', dayNum: 11, monthLabel: 'Dec', mood: 'Low', moodScore: 2, stress: 'High', stressScore: 3, sleepHours: 5.0, note: 'Keep switching between assignments and losing focus.' },
  { isoDate: '2026-12-12', shortDate: 'Dec 12', dayNum: 12, monthLabel: 'Dec', mood: 'Okay', moodScore: 3, stress: 'High', stressScore: 3, sleepHours: 5.5, note: 'Feeling worn out with two exams coming up, taking it step by step.' },
];

function calendarStyleForMood(mood: MoodLevel): string {
  switch (mood) {
    case 'Very Good':
      return 'border-[#4E745E]/50 bg-[#DCE9DF] text-[#303344]';
    case 'Good':
      return 'border-[#4E745E]/30 bg-[#EAF2EB] text-[#303344]';
    case 'Okay':
      return 'border-[#5F7594]/30 bg-[#FFF9E6] text-[#303344]';
    case 'Low':
      return 'border-[#7663A8]/35 bg-[#EBE6F8] text-[#303344]';
    case 'Very Low':
      return 'border-[#A34B69]/40 bg-[#FBEFF3] text-[#A34B69]';
  }
}

interface MyProgressPageProps {
  prototypeData: StudentPrototypeData;
  onAddGoal: (title: string, category: ProgressGoal['category']) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onOpenToolkit: () => void;
}

export function MyProgressPage({
  prototypeData,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
  onOpenToolkit,
}: MyProgressPageProps) {
  const [goalTitle, setGoalTitle] = useState('');
  const [category, setCategory] = useState<ProgressGoal['category']>('Wellbeing');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>('2026-12-12');

  // Reflect latest user-logged mood (or quick mood switch) on Dec 12 in charts & calendar
  const thirtyDayData = useMemo(() => {
    const latestToday = [...prototypeData.moodHistory]
      .reverse()
      .find((m) => m.isoDate === '2026-12-12' || m.dateLabel.includes('Dec 12'));

    return SAMPLE_30_DAYS.map((day) => {
      if (day.isoDate === '2026-12-12') {
        const resolvedMood = prototypeData.todayMood ?? latestToday?.mood ?? day.mood;
        return {
          ...day,
          mood: resolvedMood,
          moodScore: MOOD_TO_SCORE[resolvedMood],
          stress: latestToday?.stressLevel ?? day.stress,
          stressScore: latestToday?.stressLevel
            ? STRESS_TO_SCORE[latestToday.stressLevel]
            : day.stressScore,
          sleepHours: latestToday?.sleepHours ?? day.sleepHours,
          note: latestToday?.note || day.note,
        };
      }
      return day;
    });
  }, [prototypeData.moodHistory, prototypeData.todayMood]);

  const sevenDayData = useMemo(() => thirtyDayData.slice(-7), [thirtyDayData]);
  const selectedDayDetail =
    thirtyDayData.find((d) => d.isoDate === selectedCalendarDate) ??
    thirtyDayData[thirtyDayData.length - 1];

  const completedCount = prototypeData.goals.filter((g) => g.completed).length;
  const totalCount = prototypeData.goals.length || 1;
  const pct = Math.round((completedCount / totalCount) * 100);

  const goodOrBetterDays = thirtyDayData.filter((d) => d.moodScore >= 4).length;
  const avgSevenDaySleep = (
    sevenDayData.reduce((acc, d) => acc + d.sleepHours, 0) / sevenDayData.length
  ).toFixed(1);

  const handleSubmitGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    onAddGoal(goalTitle.trim(), category);
    setGoalTitle('');
  };

  return (
    <div className="animate-pb-in space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-student-display text-3xl text-[#303344]">Progress Dashboard</h1>
          <p className="mt-1 text-sm text-[#5C6073]">
            Your 7-day mood, 30-day trend, stress patterns, mood calendar, and positive wins.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenToolkit}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#EAF2EB] px-4 py-2 text-xs font-semibold text-[#4E745E] hover:bg-[#DCE9DF]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Open Calm Toolkit</span>
        </button>
      </div>

      {/* 5. Positive Progress Cards */}
      <section aria-label="Positive progress highlights" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-[#EAE7F2] bg-gradient-to-br from-[#EAF2EB] to-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#4E745E]">
              Steady Days (30d)
            </span>
            <Sun className="h-4 w-4 text-[#4E745E]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#303344]">{goodOrBetterDays} days</p>
          <p className="mt-1 text-xs text-[#5C6073]">
            Rated Good or Very Good across Nov 13 – Dec 12
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAE7F2] bg-gradient-to-br from-[#EBE6F8] to-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#7663A8]">
              Calm Toolkit Wins
            </span>
            <Heart className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#303344]">
            {prototypeData.calmMinutesCompleted} min
          </p>
          <p className="mt-1 text-xs text-[#5C6073]">
            {prototypeData.toolkitSessionsCount} grounding &amp; breathing resets completed
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAE7F2] bg-gradient-to-br from-[#FFF9E6] to-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#5F7594]">
              7-Day Sleep Avg
            </span>
            <Moon className="h-4 w-4 text-[#5F7594]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#303344]">{avgSevenDaySleep} hrs</p>
          <p className="mt-1 text-xs text-[#5C6073]">
            Tracking sleep helps catch fatigue early
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAE7F2] bg-gradient-to-br from-[#FBEFF3] to-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#A34B69]">
              Micro-Goals Progress
            </span>
            <Award className="h-4 w-4 text-[#A34B69]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#303344]">
            {completedCount}/{prototypeData.goals.length}
          </p>
          <p className="mt-1 text-xs text-[#5C6073]">{pct}% completed this week</p>
        </div>
      </section>

      {/* 1. Seven-Day Mood Chart + 3. Stress Levels */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-3">
          <div>
            <h2 className="text-base font-bold text-[#303344]">Seven-Day Mood Chart</h2>
            <p className="text-xs text-[#5C6073]">
              Dec 06 – Dec 12 · 1 (Very Low) to 5 (Very Good)
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sevenDayData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="pbMoodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7663A8" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7663A8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE7F2" />
                <XAxis dataKey="shortDate" tick={{ fill: '#5C6073', fontSize: 11 }} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: '#5C6073', fontSize: 11 }} />
                <Tooltip
                  formatter={(value: number, _name, item) => [
                    `${value}/5 (${(item.payload as SampleDayPoint).mood})`,
                    'Mood',
                  ]}
                  contentStyle={{ borderRadius: '12px', borderColor: '#EAE7F2', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="moodScore"
                  stroke="#7663A8"
                  strokeWidth={2.5}
                  fill="url(#pbMoodGrad)"
                  dot={{ r: 4, fill: '#7663A8' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-3">
          <div>
            <h2 className="text-base font-bold text-[#303344]">Stress Levels (Last 7 Days)</h2>
            <p className="text-xs text-[#5C6073]">
              Dec 06 – Dec 12 · 1 (Low) to 4 (Very High)
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sevenDayData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE7F2" />
                <XAxis dataKey="shortDate" tick={{ fill: '#5C6073', fontSize: 11 }} />
                <YAxis domain={[0, 4]} ticks={[1, 2, 3, 4]} tick={{ fill: '#5C6073', fontSize: 11 }} />
                <Tooltip
                  formatter={(value: number, _name, item) => [
                    `${value}/4 (${(item.payload as SampleDayPoint).stress})`,
                    'Stress',
                  ]}
                  contentStyle={{ borderRadius: '12px', borderColor: '#EAE7F2', fontSize: '12px' }}
                />
                <Bar dataKey="stressScore" fill="#5F7594" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* 2. Monthly Mood Trend (30 Days) */}
      <section className="rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#303344]">Monthly Mood &amp; Stress Trend</h2>
            <p className="text-xs text-[#5C6073]">
              30-day overview (Nov 13 – Dec 12, 2026) comparing mood and stress over exam season
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#5C6073]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4E745E]" aria-hidden="true" />
              Mood (1–5)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#A34B69]" aria-hidden="true" />
              Stress (1–4)
            </span>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={thirtyDayData} margin={{ top: 10, right: 14, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EAE7F2" />
              <XAxis
                dataKey="shortDate"
                interval={4}
                tick={{ fill: '#5C6073', fontSize: 11 }}
              />
              <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: '#5C6073', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ borderRadius: '12px', borderColor: '#EAE7F2', fontSize: '12px' }}
              />
              <Line
                type="monotone"
                dataKey="moodScore"
                name="Mood (1-5)"
                stroke="#4E745E"
                strokeWidth={2.5}
                dot={{ r: 2.5, fill: '#4E745E' }}
              />
              <Line
                type="monotone"
                dataKey="stressScore"
                name="Stress (1-4)"
                stroke="#A34B69"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 2.5, fill: '#A34B69' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 4. Interactive Mood Calendar */}
      <section className="rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#7663A8]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#303344]">30-Day Mood Calendar</h2>
              <p className="text-xs text-[#5C6073]">Tap any day to inspect mood, stress, and notes</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {(['Very Good', 'Good', 'Okay', 'Low', 'Very Low'] as MoodLevel[]).map((m) => (
              <span
                key={m}
                className={`rounded-full border px-2.5 py-0.5 font-semibold ${calendarStyleForMood(m)}`}
              >
                {m}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-10">
          {thirtyDayData.map((day) => {
            const isSelected = day.isoDate === selectedCalendarDate;
            return (
              <button
                key={day.isoDate}
                type="button"
                onClick={() => setSelectedCalendarDate(day.isoDate)}
                aria-pressed={isSelected}
                className={`flex flex-col items-start rounded-2xl border p-2.5 text-left transition ${calendarStyleForMood(day.mood)} ${
                  isSelected ? 'ring-2 ring-[#7663A8] shadow-xs' : 'hover:opacity-90'
                }`}
              >
                <span className="text-[10px] font-bold uppercase opacity-75">
                  {day.monthLabel} {day.dayNum}
                </span>
                <span className="mt-1 text-xs font-bold leading-tight">{day.mood}</span>
                <span className="mt-0.5 text-[10px] opacity-80">{day.sleepHours}h</span>
              </button>
            );
          })}
        </div>

        {/* Selected Day Inspection Card */}
        <div className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#303344]">
                {selectedDayDetail.shortDate}, 2026
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${calendarStyleForMood(selectedDayDetail.mood)}`}
              >
                {selectedDayDetail.mood}
              </span>
            </div>
            <span className="text-xs text-[#5C6073]">
              Stress: <strong>{selectedDayDetail.stress}</strong> · Sleep:{' '}
              <strong>{selectedDayDetail.sleepHours}h</strong>
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[#303344]">{selectedDayDetail.note}</p>
        </div>
      </section>

      {/* Weekly Micro-Goals */}
      <section className="rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#7663A8]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#303344]">Personal Micro-Goals</h2>
          </div>
          <span className="rounded-full bg-[#EBE6F8] px-3 py-1 text-xs font-semibold text-[#7663A8]">
            {pct}% complete
          </span>
        </div>

        <form onSubmit={handleSubmitGoal} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={goalTitle}
            onChange={(e) => setGoalTitle(e.target.value)}
            placeholder="Add a gentle, realistic step (e.g., 10-min walk after lunch)…"
            className="min-h-[44px] flex-1 rounded-xl border border-[#EAE7F2] bg-[#FAF9F6] px-3.5 py-2 text-sm"
          />
          <select
            aria-label="Goal category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ProgressGoal['category'])}
            className="min-h-[44px] rounded-xl border border-[#EAE7F2] bg-[#FAF9F6] px-3 py-2 text-sm"
          >
            <option value="Wellbeing">Wellbeing</option>
            <option value="Sleep">Sleep</option>
            <option value="Study">Study</option>
            <option value="Connection">Connection</option>
          </select>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#7663A8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#655296]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>

        <ul className="space-y-2.5">
          {prototypeData.goals.map((goal) => (
            <li
              key={goal.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] px-4 py-3"
            >
              <button
                type="button"
                onClick={() => onToggleGoal(goal.id)}
                className="flex flex-1 items-center gap-3 text-left"
              >
                {goal.completed ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#4E745E]" aria-hidden="true" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-[#5C6073]" aria-hidden="true" />
                )}
                <span
                  className={`text-sm ${
                    goal.completed ? 'line-through text-[#5C6073]' : 'font-medium text-[#303344]'
                  }`}
                >
                  {goal.title}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5C6073]">
                  {goal.category}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteGoal(goal.id)}
                  aria-label={`Delete goal ${goal.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5C6073] hover:bg-[#FBEFF3] hover:text-[#A34B69]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
