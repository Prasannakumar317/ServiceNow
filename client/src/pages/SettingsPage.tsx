import { useState } from 'react';
import { Bell, EyeOff, Lock, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import type { SessionInfo, StudentPrototypeData } from '../types';

interface SettingsPageProps {
  session: SessionInfo;
  settings: StudentPrototypeData['settings'];
  onUpdateSettings: (next: StudentPrototypeData['settings']) => void;
  onRevisitOnboarding: () => void;
  onResetPrototype: () => void;
}

export function SettingsPage({
  session,
  settings,
  onUpdateSettings,
  onRevisitOnboarding,
  onResetPrototype,
}: SettingsPageProps) {
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const toggleSetting = (key: 'enableLocalLlm' | 'discreetMode' | 'dailyReminderEnabled') => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
    setSavedMsg('Preference saved locally.');
    window.setTimeout(() => setSavedMsg(null), 2500);
  };

  return (
    <div className="animate-pb-in space-y-6">
      <div>
        <h1 className="font-student-display text-3xl text-[#1B1F2E]">Settings &amp; Privacy</h1>
        <p className="mt-1 text-sm text-[#5A6278]">
          Control your consent defaults, local AI companion preferences, and demo state.
        </p>
      </div>

      {savedMsg && (
        <div
          role="status"
          className="rounded-2xl border border-[#27856B]/30 bg-[#E7F7F1] px-4 py-3 text-sm font-medium text-[#1B1F2E]"
        >
          {savedMsg}
        </div>
      )}

      {/* Account Summary */}
      <section className="rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1ECFE] text-[#6D48B5]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1B1F2E]">{session.display_name}</h2>
            <p className="text-xs text-[#5A6278]">
              Demo Persona: {session.persona_key} · Role: Student (Consent Owner)
            </p>
          </div>
        </div>
      </section>

      {/* Privacy & AI Preferences */}
      <section className="rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#1B1F2E]">Privacy &amp; Companion Preferences</h2>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 text-[#6D48B5]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#1B1F2E]">
                  Allow on-device Ollama LLM when available
                </p>
                <p className="text-xs text-[#5A6278]">
                  Uses localhost:11434 when running; otherwise uses deterministic local replies.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.enableLocalLlm}
              onClick={() => toggleSetting('enableLocalLlm')}
              className={`min-h-[38px] rounded-full px-4 py-1 text-xs font-semibold transition ${
                settings.enableLocalLlm
                  ? 'bg-[#6D48B5] text-white'
                  : 'border border-[#E2E6F3] bg-white text-[#5A6278]'
              }`}
            >
              {settings.enableLocalLlm ? 'Enabled' : 'Deterministic Only'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-4">
            <div className="flex items-start gap-3">
              <EyeOff className="mt-0.5 h-4 w-4 text-[#346CB0]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#1B1F2E]">Discreet notification wording</p>
                <p className="text-xs text-[#5A6278]">
                  Keeps gentle check-in prompts neutral for shared-device privacy.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.discreetMode}
              onClick={() => toggleSetting('discreetMode')}
              className={`min-h-[38px] rounded-full px-4 py-1 text-xs font-semibold transition ${
                settings.discreetMode
                  ? 'bg-[#346CB0] text-white'
                  : 'border border-[#E2E6F3] bg-white text-[#5A6278]'
              }`}
            >
              {settings.discreetMode ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-4">
            <div className="flex items-start gap-3">
              <Bell className="mt-0.5 h-4 w-4 text-[#27856B]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#1B1F2E]">Gentle evening check-in prompt</p>
                <p className="text-xs text-[#5A6278]">
                  Optional local reminder to log mood or try a 2-minute Calm Toolkit reset.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.dailyReminderEnabled}
              onClick={() => toggleSetting('dailyReminderEnabled')}
              className={`min-h-[38px] rounded-full px-4 py-1 text-xs font-semibold transition ${
                settings.dailyReminderEnabled
                  ? 'bg-[#27856B] text-white'
                  : 'border border-[#E2E6F3] bg-white text-[#5A6278]'
              }`}
            >
              {settings.dailyReminderEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-4">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 text-[#6D48B5]" aria-hidden="true" />
              <div>
                <label htmlFor="default-expiry-days" className="text-sm font-semibold text-[#1B1F2E]">
                  Default Care Card consent duration
                </label>
                <p className="text-xs text-[#5A6278]">
                  Automatically ends staff access when the expiry window passes.
                </p>
              </div>
            </div>
            <select
              id="default-expiry-days"
              value={settings.defaultExpiryDays}
              onChange={(e) => {
                onUpdateSettings({
                  ...settings,
                  defaultExpiryDays: Number(e.target.value),
                });
                setSavedMsg('Default consent expiry updated.');
              }}
              className="min-h-[40px] rounded-xl border border-[#E2E6F3] bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value={1}>24 hours</option>
              <option value={3}>3 days</option>
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
            </select>
          </div>
        </div>
      </section>

      {/* Onboarding & Reset Actions */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-[#1B1F2E]">Prototype Controls</h2>
          <p className="text-xs text-[#5A6278]">
            Replay the welcome &amp; Support Circle wizard or reset all local demo data.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRevisitOnboarding}
            className="min-h-[42px] rounded-xl border border-[#E2E6F3] bg-[#F1ECFE] px-4 py-2 text-xs font-semibold text-[#6D48B5] hover:bg-[#e5dcfa]"
          >
            Revisit Onboarding Wizard
          </button>
          <button
            type="button"
            onClick={() => {
              onResetPrototype();
              setSavedMsg('All prototype data reset to default demo state.');
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#942958]/40 bg-[#FCEBF3] px-4 py-2 text-xs font-semibold text-[#942958] hover:bg-[#f8d8e6]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Prototype Data</span>
          </button>
        </div>
      </section>
    </div>
  );
}
