import { useState } from 'react';
import { ExternalLink, LifeBuoy, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { DemoPersona, SessionInfo } from '../types';

interface PresenterDrawerProps {
  session: SessionInfo;
  personas: DemoPersona[];
  selectedDay: number;
  onChangeDay: (day: number) => void;
  onSwitchPersona: (personaKey: string) => void;
  onTriggerUrgentScenario: () => void;
  onResetDemo: () => void;
  busy?: boolean;
}

export function PresenterDrawer({
  session,
  personas,
  selectedDay,
  onChangeDay,
  onSwitchPersona,
  onTriggerUrgentScenario,
  onResetDemo,
  busy = false,
}: PresenterDrawerProps) {
  const [open, setOpen] = useState(false);

  const openSecondSession = (personaQuery: string) => {
    const url = `${window.location.origin}/?persona=${personaQuery}&day=${selectedDay}`;
    window.open(url, '_blank', 'noopener');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open demo controls drawer"
        className="fixed bottom-4 right-4 z-30 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E0D8E6] bg-white px-4 py-2 text-xs font-semibold text-[#19151D] shadow-md hover:bg-[#F2ECFB]"
      >
        <SlidersHorizontal className="h-4 w-4 text-[#61289E]" aria-hidden="true" />
        <span>Demo Controls</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/25"
          role="dialog"
          aria-modal="true"
          aria-label="Demo Presenter Drawer"
        >
          <div className="flex h-full w-full max-w-sm flex-col border-l border-[#E0D8E6] bg-white p-5 shadow-xl overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E0D8E6] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#19151D]">Demo Presenter Controls</h2>
                <p className="text-xs text-[#554D5B]">
                  Demo-only session &amp; timeline controls
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close demo controls"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E0D8E6] text-[#554D5B] hover:bg-[#F2ECFB]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Persona Switcher */}
              <div>
                <label
                  htmlFor="demo-persona-select"
                  className="block text-xs font-semibold uppercase tracking-wide text-[#554D5B]"
                >
                  Active Tab Persona (Seeded Session)
                </label>
                <p className="mt-1 text-xs text-[#554D5B]">
                  Switching persona switches this browser tab&apos;s server-verified session token and clears in-memory chat.
                </p>
                <select
                  id="demo-persona-select"
                  value={session.persona_key}
                  disabled={busy}
                  onChange={(e) => onSwitchPersona(e.target.value)}
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-[#E0D8E6] bg-white px-3 py-2 text-sm text-[#19151D]"
                >
                  {personas.map((p) => (
                    <option key={p.persona_key} value={p.persona_key}>
                      {p.display_name} — {p.role === 'staff' ? `Staff (${p.lane_label})` : 'Student'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Two-Session Quick Launch */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#554D5B]">
                  Launch Second Browser Session
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openSecondSession('advising')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E0D8E6] bg-[#F2ECFB] px-3 py-2 text-xs font-semibold text-[#61289E] hover:bg-[#e7dcf9]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Advising Tab</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openSecondSession('counseling')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E0D8E6] bg-[#F2ECFB] px-3 py-2 text-xs font-semibold text-[#61289E] hover:bg-[#e7dcf9]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Counseling Tab</span>
                  </button>
                </div>
              </div>

              {/* Timeline Day Selector (Student Demo Days D1..D7) */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#554D5B]">
                  Student Demo Day (Reveals through day)
                </span>
                <div className="mt-2 grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                    const active = selectedDay === day;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => onChangeDay(day)}
                        aria-pressed={active}
                        className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                          active
                            ? 'border-[#61289E] bg-[#F2ECFB] text-[#61289E]'
                            : 'border-[#E0D8E6] bg-white text-[#19151D] hover:bg-[#F2ECFB]/60'
                        }`}
                      >
                        D{day}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs text-[#554D5B]">
                  Day 5 is Maya&apos;s first Tier 2 alert (sustained score 6).
                </p>
              </div>

              {/* Synthetic Urgent Help Scenario */}
              {session.role === 'student' && (
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-[#554D5B]">
                    Synthetic Tier 3 Scenario
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onTriggerUrgentScenario();
                      setOpen(false);
                    }}
                    className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#80244F] bg-[#FCE8F2] px-4 py-2 text-sm font-semibold text-[#80244F] hover:bg-[#f9d7e8]"
                  >
                    <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                    <span>Simulate explicit urgent-help request</span>
                  </button>
                </div>
              )}

              {/* Reset Demo Run */}
              <div className="border-t border-[#E0D8E6] pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    onResetDemo();
                    setOpen(false);
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#80244F] bg-white px-4 py-2 text-sm font-semibold text-[#80244F] hover:bg-[#FCE8F2]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset Demo Run</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
