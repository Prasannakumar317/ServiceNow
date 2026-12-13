import {
  ArrowLeft,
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
  onBackToHome?: () => void;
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
    accentBg: 'bg-[#EBE6F8]',
    accentText: 'text-[#7663A8]',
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
    accentBg: 'bg-[#EAF2EB]',
    accentText: 'text-[#4E745E]',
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
    accentBg: 'bg-[#FFF9E6]',
    accentText: 'text-[#5F7594]',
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
    accentBg: 'bg-[#FBEFF3]',
    accentText: 'text-[#A34B69]',
    badgeText: 'System Oversight',
    icon: UserCog,
  },
];

export function LoginPage({
  onSelectRole,
  onResetPrototype,
  onBackToHome,
  busy = false,
  onboardingCompleted,
}: LoginPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EBE6F8]/65 via-[#FAF9F6] to-[#EAF2EB]/70 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl animate-pb-in space-y-8">
        {/* Top Brand & Privacy Hero */}
        <header className="rounded-3xl border border-[#EAE7F2] bg-white/90 p-6 shadow-sm backdrop-blur sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7663A8] to-[#5F7594] text-white shadow-sm">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-student-display text-3xl sm:text-4xl text-[#303344]">
                  PulseBridge
                </h1>
                <p className="text-sm text-[#5C6073]">
                  Consent-first student wellbeing &amp; early-support prototype
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onBackToHome && (
                <button
                  type="button"
                  onClick={onBackToHome}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-xs font-semibold text-[#303344] transition hover:bg-[#EBE6F8]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
                  <span>Home</span>
                </button>
              )}
              <button
                type="button"
                onClick={onResetPrototype}
                disabled={busy}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-2 text-xs font-semibold text-[#5C6073] transition hover:bg-[#EBE6F8] hover:text-[#7663A8] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Workspace</span>
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#EBE6F8]/75 px-4 py-3 text-xs font-medium text-[#303344]">
              <Lock className="h-4 w-4 shrink-0 text-[#7663A8]" aria-hidden="true" />
              <span>Private reflections stay in your browser — never sent to staff</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#FFF9E6]/80 px-4 py-3 text-xs font-medium text-[#303344]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#5F7594]" aria-hidden="true" />
              <span>Students edit &amp; approve every 3-line Care Card before sharing</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#EAF2EB]/85 px-4 py-3 text-xs font-medium text-[#303344]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#4E745E]" aria-hidden="true" />
              <span>Trust Receipt tracks every view with one-click Revoke Access</span>
            </div>
          </div>
        </header>

        {/* Role Workspace Cards */}
        <section aria-labelledby="demo-login-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="demo-login-heading" className="text-xl font-bold text-[#303344]">
                Choose a workspace
              </h2>
              <p className="text-sm text-[#5C6073]">
                Select any role to launch its interactive workspace.
              </p>
            </div>
            {onboardingCompleted && (
              <span className="rounded-full bg-[#EAF2EB] px-3 py-1 text-xs font-semibold text-[#4E745E]">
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
                  className="group flex flex-col justify-between rounded-3xl border border-[#EAE7F2] bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7663A8]/50 hover:shadow-md disabled:opacity-60"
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

                    <h3 className="mt-4 text-xl font-bold text-[#303344]">{card.title}</h3>
                    <p className="text-xs font-semibold text-[#7663A8]">{card.subtitle}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#5C6073]">
                      {card.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#EAE7F2] pt-4 text-sm font-semibold text-[#303344]">
                    <span>{card.persona}</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#EBE6F8] text-[#7663A8] transition-transform group-hover:translate-x-1">
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <p className="text-center text-xs text-[#5C6073]">
          Interactive preview workspace · Local browser state · No real clinical calls or automatic alerts
        </p>
      </div>
    </div>
  );
}
