import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  EyeOff,
  FileHeart,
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
  onSkipToDashboard: () => void;
}

export function StudentOnboardingPage({
  studentName,
  contacts,
  noContactSelected,
  onAddContact,
  onRemoveContact,
  onToggleNoContact,
  onComplete,
  onSkipToDashboard,
}: StudentOnboardingPageProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const firstName = studentName.split(' ')[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F1ECFE]/70 via-[#F6F8FC] to-[#E7F7F1]/70 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl animate-pb-in space-y-6">
        {/* Top Progress Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E6F3] bg-white px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1ECFE] text-[#6D48B5]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1B1F2E]">PulseBridge Welcome</p>
              <p className="text-xs text-[#5A6278]">Step {step} of 3</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {[1, 2, 3].map((num) => (
              <span
                key={num}
                className={`h-2.5 rounded-full transition-all ${
                  step === num
                    ? 'w-8 bg-[#6D48B5]'
                    : step > num
                      ? 'w-4 bg-[#27856B]'
                      : 'w-4 bg-[#E2E6F3]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onSkipToDashboard}
            className="min-h-[40px] rounded-xl border border-[#E2E6F3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5A6278] hover:bg-[#F1ECFE] hover:text-[#1B1F2E]"
          >
            Skip to Dashboard
          </button>
        </div>

        {/* STEP 1: Welcome & Privacy Features */}
        {step === 1 && (
          <section className="rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-sm sm:p-8 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1ECFE] px-3 py-1 text-xs font-semibold text-[#6D48B5]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Welcome, {firstName}
              </span>
              <h1 className="font-student-display mt-3 text-3xl sm:text-4xl text-[#1B1F2E]">
                Support on your terms, never behind your back
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#5A6278]">
                PulseBridge helps you track stress, reflect privately, and ask the right campus
                team for help without retelling your story. Here are the rules we never break:
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E2E6F3] bg-[#F1ECFE]/60 p-4 space-y-2">
                <Lock className="h-5 w-5 text-[#6D48B5]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#1B1F2E]">Private by default</h2>
                <p className="text-xs leading-relaxed text-[#5A6278]">
                  AI chat and mood notes live in your browser only. Staff never see raw messages.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E6F3] bg-[#E9F2FE]/70 p-4 space-y-2">
                <FileHeart className="h-5 w-5 text-[#346CB0]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#1B1F2E]">3-line Care Cards</h2>
                <p className="text-xs leading-relaxed text-[#5A6278]">
                  If you want support, you edit and approve exactly which lines each office sees.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E6F3] bg-[#E7F7F1]/75 p-4 space-y-2">
                <EyeOff className="h-5 w-5 text-[#27856B]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#1B1F2E]">Immediate revoke</h2>
                <p className="text-xs leading-relaxed text-[#5A6278]">
                  Your Trust Receipt logs every view and lets you revoke department access in one
                  click.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#6D48B5] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#543496]"
              >
                <span>Next: Support Circle Setup</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 2: Support Circle Setup */}
        {step === 2 && (
          <section className="rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-sm sm:p-8 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F2FE] px-3 py-1 text-xs font-semibold text-[#346CB0]">
                Optional Support Circle
              </span>
              <h1 className="font-student-display mt-2 text-3xl text-[#1B1F2E]">
                Who helps you feel steady?
              </h1>
              <p className="mt-1 text-sm text-[#5A6278]">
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

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6F3] pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E2E6F3] bg-white px-4 py-2 text-sm font-medium text-[#1B1F2E] hover:bg-[#F1ECFE]/50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#6D48B5] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#543496]"
              >
                <span>Next: Review &amp; Enter</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: Summary & Enter Dashboard */}
        {step === 3 && (
          <section className="rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-sm sm:p-8 space-y-6">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E7F7F1] text-[#27856B]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-student-display text-3xl text-[#1B1F2E]">
                  You&apos;re all set, {firstName}
                </h1>
                <p className="mt-1 text-sm text-[#5A6278]">
                  Here is your calm starting setup. You can change anything anytime in Support Circle
                  or Settings.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6278]">
                  Privacy Boundary
                </p>
                <p className="mt-1 text-sm font-bold text-[#1B1F2E]">
                  On-device chat &amp; zero silent escalation
                </p>
                <p className="mt-1 text-xs text-[#5A6278]">
                  Nothing reaches campus staff without your explicit Care Card approval.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6278]">
                  Support Circle
                </p>
                <p className="mt-1 text-sm font-bold text-[#1B1F2E]">
                  {contacts.length > 0
                    ? `${contacts.length} trusted contact${contacts.length === 1 ? '' : 's'} saved`
                    : noContactSelected
                      ? 'Skipped for now (campus & peer support active)'
                      : 'No contacts added yet'}
                </p>
                {contacts.length > 0 && (
                  <p className="mt-1 text-xs text-[#5A6278]">
                    {contacts.map((c) => `${c.name} (${c.relationship})`).join(', ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6F3] pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E2E6F3] bg-white px-4 py-2 text-sm font-medium text-[#1B1F2E] hover:bg-[#F1ECFE]/50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={onComplete}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#6D48B5] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#543496]"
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
