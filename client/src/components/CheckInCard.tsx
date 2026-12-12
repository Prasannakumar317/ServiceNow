import { ChevronDown, ChevronUp, FileHeart, HelpCircle } from 'lucide-react';
import { useState } from 'react';
import type { TimelineResponse } from '../types';
import { SignalChart } from './SignalChart';

interface CheckInCardProps {
  timeline: TimelineResponse;
  onReviewCareCard: () => void;
  onDismissNotMe: () => void;
  onDismissNotNow: () => void;
}

export function CheckInCard({
  timeline,
  onReviewCareCard,
  onDismissNotMe,
  onDismissNotNow,
}: CheckInCardProps) {
  const [expanded, setExpanded] = useState(false);
  const current = timeline.current_day;

  return (
    <section
      aria-labelledby="checkin-card-heading"
      className="rounded-2xl border border-[#EAE7F2] bg-[#FBEFF3] p-5 text-[#303344]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#A34B69]">
          <FileHeart className="h-4 w-4" aria-hidden="true" />
          Optional check-in
        </span>
        <span className="text-xs font-medium text-[#5C6073]">
          Prototype check-in rule (Tier {current.tier})
        </span>
      </div>

      <h3
        id="checkin-card-heading"
        className="font-student-display mt-2 text-2xl text-[#303344]"
      >
        Would a check-in help?
      </h3>

      <p className="mt-1.5 text-base text-[#303344]">
        Sleep and deadline pressure have been elevated for two days. Nothing is shared unless you
        review and approve a Care Card.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onReviewCareCard}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#655296]"
        >
          Review a Care Card
        </button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-sm font-medium text-[#303344] hover:bg-[#EBE6F8]"
        >
          <HelpCircle className="h-4 w-4 text-[#7663A8]" aria-hidden="true" />
          <span>Why am I seeing this?</span>
          {expanded ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onDismissNotMe}
          className="inline-flex min-h-[44px] items-center rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-sm font-medium text-[#5C6073] hover:bg-[#EBE6F8] hover:text-[#303344]"
        >
          Not me
        </button>

        <button
          type="button"
          onClick={onDismissNotNow}
          className="inline-flex min-h-[44px] items-center rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-sm font-medium text-[#5C6073] hover:bg-[#EBE6F8] hover:text-[#303344]"
        >
          Not now
        </button>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4 rounded-xl border border-[#EAE7F2] bg-white p-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#A34B69]">
              Why this appeared ({current.day_label})
            </p>
            <p className="mt-1 text-sm text-[#303344]">{current.reason}</p>
            <p className="mt-1 text-xs text-[#5C6073]">
              {timeline.prototype_rule_note}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-[#EAE7F2] bg-[#EBE6F8] p-3">
              <div className="text-xs text-[#5C6073]">Sleep drift</div>
              <div className="mt-0.5 text-lg font-semibold text-[#303344]">
                {current.sleep_drift ?? '—'} <span className="text-xs font-normal">/ 3</span>
              </div>
            </div>
            <div className="rounded-xl border border-[#EAE7F2] bg-[#EBE6F8] p-3">
              <div className="text-xs text-[#5C6073]">Sentiment</div>
              <div className="mt-0.5 text-lg font-semibold text-[#303344]">
                {current.sentiment ?? '—'} <span className="text-xs font-normal">(-1..1)</span>
              </div>
            </div>
            <div className="rounded-xl border border-[#EAE7F2] bg-[#EBE6F8] p-3">
              <div className="text-xs text-[#5C6073]">Withdrawal</div>
              <div className="mt-0.5 text-lg font-semibold text-[#303344]">
                {current.withdrawal ?? '—'} <span className="text-xs font-normal">/ 3</span>
              </div>
            </div>
            <div className="rounded-xl border border-[#EAE7F2] bg-[#EBE6F8] p-3">
              <div className="text-xs text-[#5C6073]">Deadline pressure</div>
              <div className="mt-0.5 text-lg font-semibold text-[#303344]">
                {current.deadline_pressure ?? '—'} <span className="text-xs font-normal">/ 3</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#EAE7F2] px-3 py-2 text-sm">
            <span>
              <strong>Daily points:</strong> {current.daily_points ?? '—'} / 8
            </span>
            <span>
              <strong>Sustained score:</strong>{' '}
              <span className="font-semibold text-[#7663A8]">{current.sustained_score}</span> / 8
            </span>
            {timeline.upcoming_days.length > 0 && (
              <span className="text-xs text-[#5C6073]">
                Upcoming: {timeline.upcoming_days.join(', ')}
              </span>
            )}
          </div>

          <SignalChart visibleDays={timeline.visible_days} />
        </div>
      )}
    </section>
  );
}
