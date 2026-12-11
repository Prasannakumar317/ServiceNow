import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailySignal, TrendPoint } from '../types';

interface SignalChartProps {
  visibleDays: Array<DailySignal | TrendPoint>;
  title?: string;
}

export function SignalChart({
  visibleDays,
  title = 'Seven-day prototype signal trend',
}: SignalChartProps) {
  const byIndex = new Map<number, DailySignal | TrendPoint>();
  for (const d of visibleDays) {
    byIndex.set(d.day_index, d);
  }

  const maxVisibleDay = visibleDays.reduce(
    (max, d) => (d.day_index > max ? d.day_index : max),
    0
  );

  // Always lay out Day 1..Day 7 so upcoming days appear cleanly as upcoming slots
  const chartData = [1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
    const item = byIndex.get(dayNum);
    if (!item || item.day_index > maxVisibleDay) {
      return {
        day_label: `Day ${dayNum}`,
        daily_points: null,
        sustained_score: null,
        sleep_drift: null,
        status: 'Upcoming',
      };
    }
    if (item.is_missing) {
      return {
        day_label: item.day_label,
        daily_points: null,
        sustained_score: null,
        sleep_drift: null,
        status: 'Missing observation',
      };
    }
    return {
      day_label: item.day_label,
      daily_points: item.daily_points,
      sustained_score: item.sustained_score,
      sleep_drift: item.sleep_drift,
      status: 'Observed',
    };
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-[#19151D]">{title}</h4>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#554D5B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#61289E]" aria-hidden="true" />
            Sustained score (0-8)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#80244F]" aria-hidden="true" />
            Daily points (0-8)
          </span>
        </div>
      </div>

      <div
        className="h-56 w-full rounded-xl border border-[#E0D8E6] bg-white p-2"
        role="img"
        aria-label={`${title}. Missing observations and upcoming days appear as gaps.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E0D8E6" />
            <XAxis dataKey="day_label" tick={{ fill: '#554D5B', fontSize: 12 }} />
            <YAxis domain={[0, 8]} ticks={[0, 2, 4, 5, 6, 8]} tick={{ fill: '#554D5B', fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E0D8E6',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#19151D',
              }}
            />
            <ReferenceLine
              y={5}
              stroke="#80244F"
              strokeDasharray="4 4"
              label={{ value: 'Tier 2 threshold (5)', position: 'insideTopRight', fill: '#80244F', fontSize: 11 }}
            />
            <Line
              type="monotone"
              dataKey="daily_points"
              name="Daily points"
              stroke="#80244F"
              strokeWidth={2}
              dot={{ r: 4, fill: '#80244F' }}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="sustained_score"
              name="Sustained score"
              stroke="#61289E"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#61289E' }}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <details className="rounded-xl border border-[#E0D8E6] bg-white px-3 py-2 text-xs text-[#19151D]">
        <summary className="cursor-pointer font-medium text-[#61289E] min-h-[44px] flex items-center">
          Text &amp; table equivalent of seven-day signals
        </summary>
        <div className="mt-2 overflow-x-auto pb-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0D8E6] text-[#554D5B]">
                <th className="py-1.5 pr-3">Day</th>
                <th className="py-1.5 pr-3">Sleep (0-3)</th>
                <th className="py-1.5 pr-3">Sentiment (-1..1)</th>
                <th className="py-1.5 pr-3">Withdrawal (0-3)</th>
                <th className="py-1.5 pr-3">Deadlines (0-3)</th>
                <th className="py-1.5 pr-3">Daily pts</th>
                <th className="py-1.5">Sustained</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5, 6, 7].map((d) => {
                const item = byIndex.get(d);
                if (!item || item.day_index > maxVisibleDay) {
                  return (
                    <tr key={d} className="border-b border-[#E0D8E6]/60 text-[#554D5B]">
                      <td className="py-1.5 pr-3 font-medium">Day {d}</td>
                      <td colSpan={6} className="py-1.5 italic">
                        Upcoming (not yet reached)
                      </td>
                    </tr>
                  );
                }
                if (item.is_missing) {
                  return (
                    <tr key={d} className="border-b border-[#E0D8E6]/60 text-[#554D5B]">
                      <td className="py-1.5 pr-3 font-medium">{item.day_label}</td>
                      <td colSpan={6} className="py-1.5 italic">
                        Missing observation (gap shown on chart; sustained score resets to 0)
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={d} className="border-b border-[#E0D8E6]/60">
                    <td className="py-1.5 pr-3 font-medium">{item.day_label}</td>
                    <td className="py-1.5 pr-3">{item.sleep_drift}</td>
                    <td className="py-1.5 pr-3">{item.sentiment}</td>
                    <td className="py-1.5 pr-3">{item.withdrawal}</td>
                    <td className="py-1.5 pr-3">{item.deadline_pressure}</td>
                    <td className="py-1.5 pr-3">{item.daily_points}</td>
                    <td className="py-1.5 font-semibold text-[#61289E]">{item.sustained_score}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
