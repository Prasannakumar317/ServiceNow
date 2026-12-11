import {
  ArrowRight,
  GraduationCap,
  HeartPulse,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
} from 'lucide-react';
import type { DemoRoleId } from '../types';

interface LoginPageProps {
  onSelectRole: (role: DemoRoleId) => void;
  onResetPrototype: () => void;
  busy?: boolean;
  onboardingCompleted: boolean;
}

const ROLE_CARDS: Array<{
  id: DemoRoleId;
  title: string;
  subtitle: string;
  persona: string;
  description: string;
  accentBg: string;
  accentText: string;
  badgeText: string;
  icon: typeof GraduationCap;
}> = [
  {
    id: 'student',
    title: 'Student',
    subtitle: 'Maya Lin · 2nd Year CS',
    persona: 'Private reflection, Care Card consent & Support Circle',
    description:
      'Explore the welcome wizard, AI companion, mood tracker, calm toolkit, Care Card sharing, and Trust Receipt.',
    accentBg: 'bg-[#F1ECFE]',
    accentText: 'text-[#6D48B5]',
    badgeText: 'Consent Owner',
    icon: GraduationCap,
  },
  {
    id: 'counsellor',
    title: 'Counsellor',
    subtitle: 'Dr. Priya Nair · Campus Counseling',
    persona: 'Consented Wellness Queue',
    description:
      'Review consented 3-line Care Cards & 7-day trend charts (zero chat transcripts) and confirm intake slots.',
    accentBg: 'bg-[#E7F7F1]',
    accentText: 'text-[#27856B]',
    badgeText: 'Counseling Lane',
    icon: HeartPulse,
  },
  {
    id: 'welfare_admin',
    title: 'Welfare Admin',
    subtitle: 'Jordan Alvarez · Advising & Student Welfare',
    persona: 'Academic & Welfare Case Queue',
    description:
      'Inspect allowlisted stressor & support fields for Academic Advising cases and schedule first-contact check-ins.',
    accentBg: 'bg-[#E9F2FE]',
    accentText: 'text-[#346CB0]',
    badgeText: 'Welfare Lane',
    icon: Users,
  },
  {
    id: 'super_admin',
    title: 'Super Admin',
    subtitle: 'Campus Wellbeing Operations',
    persona: 'Routing Rules & Privacy Oversight',
    description:
      'Configure department routing lanes, monitor anonymized SLA metrics, and audit zero-transcript compliance.',
    accentBg: 'bg-[#FCEBF3]',
    accentText: 'text-[#942958]',
    badgeText: 'System Oversight',
    icon: UserCog,
  },
];

export function LoginPage({
  onSelectRole,
  onResetPrototype,
  busy = false,
  onboardingCompleted,
}: LoginPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1ECFE]/65 via-[#F6F8FC] to-[#E7F7F1]/70 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl animate-pb-in space-y-8">
        {/* Top Brand & Privacy Hero */}
        <header className="rounded-3xl border border-[#E2E6F3] bg-white/90 p-6 shadow-sm backdrop-blur sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6D48B5] to-[#346CB0] text-white shadow-sm">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-student-display text-3xl sm:text-4xl text-[#1B1F2E]">
                  PulseBridge
                </h1>
                <p className="text-sm text-[#5A6278]">
                  Consent-first student wellbeing &amp; early-support prototype
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onResetPrototype}
              disabled={busy}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E2E6F3] bg-white px-3.5 py-2 text-xs font-semibold text-[#5A6278] transition hover:bg-[#F1ECFE] hover:text-[#6D48B5] disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Demo State</span>
            </button>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#F1ECFE]/75 px-4 py-3 text-xs font-medium text-[#1B1F2E]">
              <Lock className="h-4 w-4 shrink-0 text-[#6D48B5]" aria-hidden="true" />
              <span>Private reflections stay in your browser — never sent to staff</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#E9F2FE]/80 px-4 py-3 text-xs font-medium text-[#1B1F2E]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#346CB0]" aria-hidden="true" />
              <span>Students edit &amp; approve every 3-line Care Card before sharing</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#E7F7F1]/85 px-4 py-3 text-xs font-medium text-[#1B1F2E]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#27856B]" aria-hidden="true" />
              <span>Trust Receipt tracks every view with one-click Revoke Access</span>
            </div>
          </div>
        </header>

        {/* Demo Login Cards */}
        <section aria-labelledby="demo-login-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="demo-login-heading" className="text-xl font-bold text-[#1B1F2E]">
                Choose a demo workspace
              </h2>
              <p className="text-sm text-[#5A6278]">
                Instant prototype login — select any role to launch its interactive dashboard.
              </p>
            </div>
            {onboardingCompleted && (
              <span className="rounded-full bg-[#E7F7F1] px-3 py-1 text-xs font-semibold text-[#27856B]">
                Student onboarding saved locally
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={busy}
                  onClick={() => onSelectRole(card.id)}
                  className="group flex flex-col justify-between rounded-3xl border border-[#E2E6F3] bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#6D48B5]/50 hover:shadow-md disabled:opacity-60"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.accentBg} ${card.accentText}`}
                      >
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${card.accentBg} ${card.accentText}`}
                      >
                        {card.badgeText}
                      </span>
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-[#1B1F2E]">{card.title}</h3>
                    <p className="text-xs font-semibold text-[#6D48B5]">{card.subtitle}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#5A6278]">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#E2E6F3] pt-4 text-sm font-semibold text-[#1B1F2E]">
                    <span>{card.persona}</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F1ECFE] text-[#6D48B5] transition-transform group-hover:translate-x-1">
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <p className="text-center text-xs text-[#5A6278]">
          Hackathon demonstration prototype · Synthetic demo profiles &amp; local state · No real
          clinical calls or automatic alerts
        </p>
      </div>
    </div>
  );
}
