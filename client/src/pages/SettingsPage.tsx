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
        <h1 className="font-student-display text-3xl text-[#303344]">Settings &amp; Privacy</h1>
        <p className="mt-1 text-sm text-[#5C6073]">
          Control your consent defaults, local AI companion preferences, and workspace data.
        </p>
      </div>

      {savedMsg && (
        <div
          role="status"
          className="rounded-2xl border border-[#4E745E]/30 bg-[#EAF2EB] px-4 py-3 text-sm font-medium text-[#303344]"
        >
          {savedMsg}
        </div>
      )}

      {/* Account Summary */}
      <section className="rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EBE6F8] text-[#7663A8]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#303344]">{session.display_name}</h2>
            <p className="text-xs text-[#5C6073]">
              Active Profile: {session.persona_key} · Role: Student (Consent Owner)
            </p>
          </div>
        </div>
      </section>

      {/* Privacy & AI Preferences */}
      <section className="rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#303344]">Privacy &amp; Companion Preferences</h2>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 text-[#7663A8]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#303344]">
                  Allow on-device Ollama LLM when available
                </p>
                <p className="text-xs text-[#5C6073]">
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
                  ? 'bg-[#7663A8] text-white'
                  : 'border border-[#EAE7F2] bg-white text-[#5C6073]'
              }`}
            >
              {settings.enableLocalLlm ? 'Enabled' : 'Deterministic Only'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-4">
            <div className="flex items-start gap-3">
              <EyeOff className="mt-0.5 h-4 w-4 text-[#5F7594]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#303344]">Discreet notification wording</p>
                <p className="text-xs text-[#5C6073]">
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
                  ? 'bg-[#5F7594] text-white'
                  : 'border border-[#EAE7F2] bg-white text-[#5C6073]'
              }`}
            >
              {settings.discreetMode ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-4">
            <div className="flex items-start gap-3">
              <Bell className="mt-0.5 h-4 w-4 text-[#4E745E]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#303344]">Gentle evening check-in prompt</p>
                <p className="text-xs text-[#5C6073]">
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
                  ? 'bg-[#4E745E] text-white'
                  : 'border border-[#EAE7F2] bg-white text-[#5C6073]'
              }`}
            >
              {settings.dailyReminderEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE7F2] bg-[#FAF9F6] p-4">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 text-[#7663A8]" aria-hidden="true" />
              <div>
                <label htmlFor="default-expiry-days" className="text-sm font-semibold text-[#303344]">
                  Default Care Card consent duration
                </label>
                <p className="text-xs text-[#5C6073]">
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
              className="min-h-[40px] rounded-xl border border-[#EAE7F2] bg-white px-3 py-1.5 text-xs font-semibold"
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
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#EAE7F2] bg-white p-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-[#303344]">Workspace Controls</h2>
          <p className="text-xs text-[#5C6073]">
            Replay the welcome &amp; Support Circle wizard or reset all local workspace data.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRevisitOnboarding}
            className="min-h-[42px] rounded-xl border border-[#ECE8F5] bg-[#EDE7FA] px-4 py-2 text-xs font-semibold text-[#6B54A8] hover:bg-[#E2D9F7]"
          >
            Revisit Onboarding Wizard
          </button>
          <button
            type="button"
            onClick={() => {
              onResetPrototype();
              setSavedMsg('All workspace data reset to default state.');
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#EED6DC] bg-[#F9ECEF] px-4 py-2 text-xs font-semibold text-[#9E475A] hover:bg-[#F3E0E5]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Workspace Data</span>
          </button>
        </div>
      </section>
    </div>
  );
}
