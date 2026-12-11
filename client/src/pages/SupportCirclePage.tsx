import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { SupportCircleManager } from '../components/SupportCircleManager';
import { clearCrisisPlan, saveCrisisPlan } from '../lib/api';
import type { CrisisPlan, SupportContact } from '../types';

interface SupportCirclePageProps {
  contacts: SupportContact[];
  noContactSelected: boolean;
  crisisPlan: CrisisPlan | null;
  onAddContact: (contact: Omit<SupportContact, 'id' | 'createdAt'>) => void;
  onRemoveContact: (id: string) => void;
  onToggleNoContact: (selected: boolean) => void;
  onCrisisPlanChange: (plan: CrisisPlan | null) => void;
}

export function SupportCirclePage({
  contacts,
  noContactSelected,
  crisisPlan,
  onAddContact,
  onRemoveContact,
  onToggleNoContact,
  onCrisisPlanChange,
}: SupportCirclePageProps) {
  const [planAction, setPlanAction] = useState(
    crisisPlan?.authorized_action ?? 'Notify my campus care coordinator for a wellness check'
  );
  const [planRecipient, setPlanRecipient] = useState(
    crisisPlan?.authorized_recipient ?? (contacts[0]?.name || 'Campus Care Coordinator (Demo)')
  );
  const [planNotes, setPlanNotes] = useState(
    crisisPlan?.notes ?? 'Prefer text or quiet check-in first.'
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const saved = await saveCrisisPlan({
        enabled: true,
        authorized_action: planAction,
        authorized_recipient: planRecipient,
        notes: planNotes,
      });
      onCrisisPlanChange(saved);
      setStatusMsg('Pre-authorized Ulysses Contract saved.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to save plan.');
    }
  };

  const handleClearPlan = async () => {
    await clearCrisisPlan();
    onCrisisPlanChange(null);
    setStatusMsg('Safety plan cleared.');
  };

  return (
    <div className="animate-pb-in space-y-6">
      <div>
        <h1 className="font-student-display text-3xl text-[#1B1F2E]">Support Circle</h1>
        <p className="mt-1 text-sm text-[#5A6278]">
          Manage friends, family, or mentors you trust—plus your optional calm-state safety plan.
        </p>
      </div>

      <SupportCircleManager
        contacts={contacts}
        noContactSelected={noContactSelected}
        onAddContact={onAddContact}
        onRemoveContact={onRemoveContact}
        onToggleNoContact={onToggleNoContact}
      />

      {/* Preserved Ulysses Contract calm-state safety plan */}
      <section className="rounded-3xl border border-[#E2E6F3] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1ECFE] text-[#6D48B5]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#1B1F2E]">
              Calm-State Safety Plan (Ulysses Contract)
            </h2>
            <p className="text-xs text-[#5A6278]">
              Optional: pre-authorize one specific step to appear on your Urgent Help screen if you
              ever open it. Nothing ever sends automatically.
            </p>
          </div>
        </div>

        {statusMsg && (
          <p role="status" className="rounded-xl bg-[#E7F7F1] px-3 py-2 text-xs font-semibold text-[#27856B]">
            {statusMsg}
          </p>
        )}

        <form onSubmit={handleSavePlan} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sc-plan-action" className="block text-xs font-semibold text-[#1B1F2E]">
                Pre-authorized action
              </label>
              <input
                id="sc-plan-action"
                type="text"
                required
                value={planAction}
                onChange={(e) => setPlanAction(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E6F3] bg-[#F6F8FC] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sc-plan-recipient" className="block text-xs font-semibold text-[#1B1F2E]">
                Authorized recipient
              </label>
              <input
                id="sc-plan-recipient"
                type="text"
                required
                value={planRecipient}
                onChange={(e) => setPlanRecipient(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E6F3] bg-[#F6F8FC] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sc-plan-notes" className="block text-xs font-semibold text-[#1B1F2E]">
              Preferences or notes
            </label>
            <textarea
              id="sc-plan-notes"
              rows={2}
              value={planNotes}
              onChange={(e) => setPlanNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2E6F3] bg-[#F6F8FC] p-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#6D48B5] px-5 py-2 text-sm font-semibold text-white hover:bg-[#543496]"
            >
              {crisisPlan ? 'Update Safety Plan' : 'Save Safety Plan'}
            </button>
            {crisisPlan && (
              <button
                type="button"
                onClick={handleClearPlan}
                className="min-h-[44px] rounded-xl border border-[#E2E6F3] bg-white px-4 py-2 text-sm font-medium text-[#5A6278] hover:bg-[#FCEBF3] hover:text-[#942958]"
              >
                Clear Plan
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
