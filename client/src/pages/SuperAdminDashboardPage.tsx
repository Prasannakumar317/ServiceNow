import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Lock,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import type { LaneSlug, RoutingRule } from '../types';

interface SuperAdminDashboardPageProps {
  routingRules: RoutingRule[];
  onToggleRule: (lane: LaneSlug) => void;
  onUpdateSla: (lane: LaneSlug, slaTarget: string) => void;
  onResetPrototype: () => void;
  onLogout: () => void;
}

export function SuperAdminDashboardPage({
  routingRules,
  onToggleRule,
  onUpdateSla,
  onResetPrototype,
  onLogout,
}: SuperAdminDashboardPageProps) {
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#1B1F2E]">
      <header className="border-b border-[#E2E6F3] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FCEBF3] text-[#942958]">
              <Sliders className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#FCEBF3] px-2.5 py-0.5 text-xs font-semibold text-[#942958]">
                  Super Admin Console
                </span>
                <span className="text-xs text-[#5A6278]">Zero-Transcript Governance</span>
              </div>
              <h1 className="text-xl font-bold text-[#1B1F2E]">
                Campus Wellbeing System Overview
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetPrototype();
                setNotice('Prototype data reset to initial seeded state.');
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E2E6F3] bg-white px-3.5 py-2 text-xs font-semibold text-[#5A6278] hover:bg-[#F1ECFE] hover:text-[#6D48B5]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E2E6F3] bg-white px-4 py-2 text-sm font-semibold text-[#1B1F2E] hover:bg-[#F1ECFE]"
            >
              <LogOut className="h-4 w-4 text-[#6D48B5]" aria-hidden="true" />
              <span>Switch Role</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl animate-pb-in space-y-6 px-4 py-6 pb-20 sm:px-6">
        {notice && (
          <div
            role="status"
            className="rounded-2xl border border-[#27856B]/30 bg-[#E7F7F1] px-4 py-3 text-sm font-medium text-[#1B1F2E]"
          >
            {notice}
          </div>
        )}

        {/* Privacy Notice */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#6D48B5]/25 bg-[#F1ECFE] p-4">
          <div className="flex items-center gap-3">
            <Lock className="h-5 w-5 shrink-0 text-[#6D48B5]" aria-hidden="true" />
            <p className="text-sm text-[#1B1F2E]">
              <strong>Privacy Firewall Active:</strong> Super Admins manage lane routing &amp;
              aggregated SLA targets only. Individual student reflections and Care Card contents are
              never exposed here.
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#27856B]">
            100% Consent-Gated
          </span>
        </section>

        {/* Aggregate KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Active Support Lanes', value: `${routingRules.filter((r) => r.active).length} / ${routingRules.length}`, tone: 'bg-[#F1ECFE] text-[#6D48B5]' },
            { label: 'Avg First-Contact Target', value: '1.8 days', tone: 'bg-[#E7F7F1] text-[#27856B]' },
            { label: 'Raw Transcripts Exposed', value: '0', tone: 'bg-[#E9F2FE] text-[#346CB0]' },
            { label: 'Audit Coverage', value: 'Fail-closed', tone: 'bg-[#FCEBF3] text-[#942958]' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-[#E2E6F3] bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6278]">
                {stat.label}
              </p>
              <p className={`mt-2 inline-block rounded-xl px-3 py-1 text-2xl font-bold ${stat.tone}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </section>

        {/* Lane Routing Rules */}
        <section className="rounded-2xl border border-[#E2E6F3] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1B1F2E]">Department Routing Table</h2>
              <p className="text-xs text-[#5A6278]">
                Toggle lane availability and SLA targets for student-approved Care Cards.
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-[#27856B]" aria-hidden="true" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E6F3] text-xs uppercase tracking-wide text-[#5A6278]">
                  <th className="py-2.5 pr-4">Department</th>
                  <th className="py-2.5 pr-4">Lead Contact</th>
                  <th className="py-2.5 pr-4">SLA Target</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6F3]">
                {routingRules.map((rule) => (
                  <tr key={rule.lane}>
                    <td className="py-3 pr-4 font-semibold text-[#1B1F2E]">
                      {rule.departmentName}
                    </td>
                    <td className="py-3 pr-4 text-[#5A6278]">{rule.leadStaff}</td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`SLA target for ${rule.departmentName}`}
                        value={rule.slaTarget}
                        onChange={(e) => {
                          onUpdateSla(rule.lane, e.target.value);
                          setNotice(`Updated SLA target for ${rule.departmentName} to ${e.target.value}.`);
                        }}
                        className="rounded-lg border border-[#E2E6F3] bg-[#F6F8FC] px-2.5 py-1.5 text-xs font-medium text-[#1B1F2E]"
                      >
                        <option value="< 12 hours">&lt; 12 hours</option>
                        <option value="< 24 hours">&lt; 24 hours</option>
                        <option value="< 48 hours">&lt; 48 hours</option>
                        <option value="< 72 hours">&lt; 72 hours</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          rule.active
                            ? 'bg-[#E7F7F1] text-[#27856B]'
                            : 'bg-[#F6F8FC] text-[#5A6278]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {rule.active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onToggleRule(rule.lane);
                          setNotice(
                            `${rule.departmentName} ${rule.active ? 'paused' : 'activated'} in routing table.`
                          );
                        }}
                        className="min-h-[38px] rounded-xl border border-[#E2E6F3] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B1F2E] hover:bg-[#F1ECFE]"
                      >
                        {rule.active ? 'Pause lane' : 'Enable lane'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* System Health & Compliance Feed */}
        <section className="rounded-2xl border border-[#E2E6F3] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#346CB0]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#1B1F2E]">System Privacy Health (Simulated)</h2>
          </div>
          <ul className="space-y-2 text-xs text-[#5A6278]">
            <li className="flex items-center justify-between rounded-xl bg-[#F6F8FC] px-3.5 py-2.5">
              <span>Consent guard allowlist verification on all staff endpoints</span>
              <span className="font-semibold text-[#27856B]">Passing</span>
            </li>
            <li className="flex items-center justify-between rounded-xl bg-[#F6F8FC] px-3.5 py-2.5">
              <span>Immediate passport revocation &amp; fail-closed audit logging</span>
              <span className="font-semibold text-[#27856B]">Verified</span>
            </li>
            <li className="flex items-center justify-between rounded-xl bg-[#F6F8FC] px-3.5 py-2.5">
              <span>Tier 3 urgent help bypass (no scores or Care Cards required)</span>
              <span className="font-semibold text-[#27856B]">Active</span>
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}
