import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  EyeOff,
  FileHeart,
  Home,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SupportCircleManager } from '../components/SupportCircleManager';
import type { SupportContact } from '../types';

interface StudentOnboardingPageProps {
  studentName: string;
  contacts: SupportContact[];
  noContactSelected: boolean;
  onAddContact: (contact: Omit<SupportContact, 'id' | 'createdAt'>) => void;
  onRemoveContact: (id: string) => void;
  onToggleNoContact: (selected: boolean) => void;
  onComplete: () => void;
  onBackToHome: () => void;
}

export function StudentOnboardingPage({
  studentName,
  contacts,
  noContactSelected,
  onAddContact,
  onRemoveContact,
  onToggleNoContact,
  onComplete,
  onBackToHome,
}: StudentOnboardingPageProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const firstName = studentName.split(' ')[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EBE6F8]/70 via-[#FAF9F6] to-[#EAF2EB]/70 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl animate-pb-in space-y-6">
        {/* Top Progress Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE7F2] bg-white px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBE6F8] text-[#7663A8]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#303344]">PulseBridge Welcome</p>
              <p className="text-xs text-[#5C6073]">Step {step} of 3</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {[1, 2, 3].map((num) => (
              <span
                key={num}
                className={`h-2.5 rounded-full transition-all ${
                  step === num
                    ? 'w-8 bg-[#7663A8]'
                    : step > num
                      ? 'w-4 bg-[#4E745E]'
                      : 'w-4 bg-[#EAE7F2]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#EAE7F2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5C6073] hover:bg-[#EBE6F8] hover:text-[#303344]"
          >
            <Home className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
            <span>Home</span>
          </button>
        </div>

        {/* STEP 1: Welcome & Privacy Features */}
        {step === 1 && (
          <section className="rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-sm sm:p-8 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBE6F8] px-3 py-1 text-xs font-semibold text-[#7663A8]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Welcome, {firstName}
              </span>
              <h1 className="font-student-display mt-3 text-3xl sm:text-4xl text-[#303344]">
                Support on your terms, never behind your back
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#5C6073]">
                PulseBridge helps you track stress, reflect privately, and ask the right campus
                team for help without retelling your story. Here are the rules we never break:
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#EAE7F2] bg-[#EBE6F8]/60 p-4 space-y-2">
                <Lock className="h-5 w-5 text-[#7663A8]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#303344]">Private by default</h2>
                <p className="text-xs leading-relaxed text-[#5C6073]">
                  AI chat and mood notes live in your browser only. Staff never see raw messages.
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE7F2] bg-[#FFF9E6]/70 p-4 space-y-2">
                <FileHeart className="h-5 w-5 text-[#5F7594]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#303344]">3-line Care Cards</h2>
                <p className="text-xs leading-relaxed text-[#5C6073]">
                  If you want support, you edit and approve exactly which lines each office sees.
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE7F2] bg-[#EAF2EB]/75 p-4 space-y-2">
                <EyeOff className="h-5 w-5 text-[#4E745E]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#303344]">Immediate revoke</h2>
                <p className="text-xs leading-relaxed text-[#5C6073]">
                  Your Trust Receipt logs every view and lets you revoke department access in one
                  click.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#655296]"
              >
                <span>Next: Support Circle Setup</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 2: Support Circle Setup */}
        {step === 2 && (
          <section className="rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-sm sm:p-8 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF9E6] px-3 py-1 text-xs font-semibold text-[#5F7594]">
                Optional Support Circle
              </span>
              <h1 className="font-student-display mt-2 text-3xl text-[#303344]">
                Who helps you feel steady?
              </h1>
              <p className="mt-1 text-sm text-[#5C6073]">
                Add a friend, family member, or campus mentor you trust—or choose &ldquo;I don&apos;t
                have anyone to add right now.&rdquo; Saved locally in your browser.
              </p>
            </div>

            <SupportCircleManager
              contacts={contacts}
              noContactSelected={noContactSelected}
              onAddContact={onAddContact}
              onRemoveContact={onRemoveContact}
              onToggleNoContact={onToggleNoContact}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE7F2] pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-4 py-2 text-sm font-medium text-[#303344] hover:bg-[#EBE6F8]/50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#655296]"
              >
                <span>Next: Review &amp; Enter</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: Summary & Enter Dashboard */}
        {step === 3 && (
          <section className="rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-sm sm:p-8 space-y-6">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EAF2EB] text-[#4E745E]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-student-display text-3xl text-[#303344]">
                  You&apos;re all set, {firstName}
                </h1>
                <p className="mt-1 text-sm text-[#5C6073]">
                  Here is your calm starting setup. You can change anything anytime in Support Circle
                  or Settings.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                  Privacy Boundary
                </p>
                <p className="mt-1 text-sm font-bold text-[#303344]">
                  On-device chat &amp; zero silent escalation
                </p>
                <p className="mt-1 text-xs text-[#5C6073]">
                  Nothing reaches campus staff without your explicit Care Card approval.
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5C6073]">
                  Support Circle
                </p>
                <p className="mt-1 text-sm font-bold text-[#303344]">
                  {contacts.length > 0
                    ? `${contacts.length} trusted contact${contacts.length === 1 ? '' : 's'} saved`
                    : noContactSelected
                      ? 'Skipped for now (campus & peer support active)'
                      : 'No contacts added yet'}
                </p>
                {contacts.length > 0 && (
                  <p className="mt-1 text-xs text-[#5C6073]">
                    {contacts.map((c) => `${c.name} (${c.relationship})`).join(', ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE7F2] pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#EAE7F2] bg-white px-4 py-2 text-sm font-medium text-[#303344] hover:bg-[#EBE6F8]/50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={onComplete}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#655296]"
              >
                <span>Open Student Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
