import { useState } from 'react';
import { ExternalLink, LifeBuoy, RotateCcw, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { DEMO_SCENARIOS } from '../lib/demoScenarios';
import type { DemoPersona, DemoRoleId, DemoScenarioId, SessionInfo } from '../types';

interface PresenterDrawerProps {
  session: SessionInfo | null;
  personas: DemoPersona[];
  selectedDay: number;
  activeScenarioId: DemoScenarioId;
  demoMode?: boolean;
  onSelectScenario: (scenarioId: DemoScenarioId) => void;
  onQuickSwitchRole?: (role: DemoRoleId) => void;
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
  activeScenarioId,
  demoMode = true,
  onSelectScenario,
  onQuickSwitchRole,
  onChangeDay,
  onSwitchPersona,
  onTriggerUrgentScenario,
  onResetDemo,
  busy = false,
}: PresenterDrawerProps) {
  const [open, setOpen] = useState(false);

  if (!demoMode) return null;

  const openSecondSession = (personaQuery: string) => {
    const url = `${window.location.origin}/?persona=${personaQuery}&day=${selectedDay}&scenario=${activeScenarioId}`;
    window.open(url, '_blank', 'noopener');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open scenario controls drawer"
        className="fixed bottom-4 right-4 z-30 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#ECE8F5] bg-white px-4 py-2 text-xs font-semibold text-[#6B54A8] shadow-sm hover:bg-[#EDE7FA]"
      >
        <SlidersHorizontal className="h-4 w-4 text-[#6B54A8]" aria-hidden="true" />
        <span>Scenario Controls</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/25"
          role="dialog"
          aria-modal="true"
          aria-label="Scenario Controls Drawer"
        >
          <div className="flex h-full w-full max-w-sm flex-col border-l border-[#ECE8F5] bg-white p-5 shadow-xl overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#ECE8F5] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#303344]">Scenario &amp; Role Controls</h2>
                <p className="text-xs text-[#5C6073]">
                  Support tier &amp; workspace switcher
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close scenario controls"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#ECE8F5] text-[#5C6073] hover:bg-[#EDE7FA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Quick Role Switcher */}
              {onQuickSwitchRole && (
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                    Quick Switch Role Dashboard
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['student', 'Student'],
                        ['counsellor', 'Counsellor'],
                        ['welfare_admin', 'Welfare Admin'],
                        ['super_admin', 'Super Admin'],
                      ] as const
                    ).map(([roleId, label]) => (
                      <button
                        key={roleId}
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          onQuickSwitchRole(roleId);
                          setOpen(false);
                        }}
                        className="min-h-[38px] rounded-xl border border-[#EAE7F2] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#303344] hover:border-[#7663A8]/40 hover:bg-[#EBE6F8]"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 7 Predefined Demo Scenarios */}
              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                  <Sparkles className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
                  <span>Predefined Scenarios (Instant Switch)</span>
                </span>
                <div className="mt-2 space-y-1.5">
                  {DEMO_SCENARIOS.map((sc) => {
                    const active = activeScenarioId === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          onSelectScenario(sc.id);
                          setOpen(false);
                        }}
                        aria-pressed={active}
                        className={`flex w-full items-start justify-between gap-2 rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-[#7663A8] bg-[#EBE6F8]'
                            : 'border-[#EAE7F2] bg-[#FAF9F6]/60 hover:bg-[#EBE6F8]/50'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-[#303344]">
                            {sc.number}. {sc.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#5C6073]">{sc.summary}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            sc.id === 'urgent_help' || sc.tier === 3
                              ? 'bg-[#FBEFF3] text-[#A34B69]'
                              : sc.tier === 2
                                ? 'bg-[#FFF9E6] text-[#5F7594]'
                                : 'bg-[#EAF2EB] text-[#4E745E]'
                          }`}
                        >
                          {sc.id === 'urgent_help' ? 'Urgent' : `Tier ${sc.tier}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Persona Switcher */}
              {session && (
                <div>
                  <label
                    htmlFor="demo-persona-select"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#5C6073]"
                  >
                    Active Tab Persona
                  </label>
                  <select
                    id="demo-persona-select"
                    value={session.persona_key}
                    disabled={busy}
                    onChange={(e) => onSwitchPersona(e.target.value)}
                    className="mt-2 min-h-[44px] w-full rounded-xl border border-[#EAE7F2] bg-white px-3 py-2 text-sm text-[#303344]"
                  >
                    {personas.map((p) => (
                      <option key={p.persona_key} value={p.persona_key}>
                        {p.display_name} — {p.role === 'staff' ? `Staff (${p.lane_label})` : 'Student'}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Two-Session Quick Launch */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                  Launch Second Browser Session
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openSecondSession('advising')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#EAE7F2] bg-[#EBE6F8] px-3 py-2 text-xs font-semibold text-[#7663A8] hover:bg-[#E0D8F4]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Welfare / Advising</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openSecondSession('counseling')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#EAE7F2] bg-[#EBE6F8] px-3 py-2 text-xs font-semibold text-[#7663A8] hover:bg-[#E0D8F4]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Counsellor Tab</span>
                  </button>
                </div>
              </div>

              {/* Timeline Day Selector (Days D1..D7) */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                  Check-In Timeline Day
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
                        className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                          active
                            ? 'border-[#7663A8] bg-[#EBE6F8] text-[#7663A8]'
                            : 'border-[#EAE7F2] bg-white text-[#303344] hover:bg-[#EBE6F8]/60'
                        }`}
                      >
                        D{day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Urgent Help Shortcut */}
              {session?.role === 'student' && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      onTriggerUrgentScenario();
                      setOpen(false);
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#A34B69]/40 bg-[#FBEFF3] px-4 py-2 text-sm font-semibold text-[#A34B69] hover:bg-[#F5DFEA]"
                  >
                    <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                    <span>Open Urgent Help Screen</span>
                  </button>
                </div>
              )}

              {/* Reset Session */}
              <div className="border-t border-[#ECE8F5] pt-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    onResetDemo();
                    setOpen(false);
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#EED6DC] bg-white px-4 py-2 text-sm font-semibold text-[#9E475A] hover:bg-[#F9ECEF]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset Workspace</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
