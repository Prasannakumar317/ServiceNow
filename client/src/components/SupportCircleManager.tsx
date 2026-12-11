import { useState } from 'react';
import { HeartHandshake, Plus, ShieldCheck, Trash2, UserCheck, UserPlus } from 'lucide-react';
import type { SupportContact, SupportRelationship } from '../types';

const RELATIONSHIPS: SupportRelationship[] = [
  'Close Friend',
  'Peer / Classmate',
  'Family / Guardian',
  'RA / Campus Mentor',
  'Other',
];

interface SupportCircleManagerProps {
  contacts: SupportContact[];
  noContactSelected: boolean;
  onAddContact: (contact: Omit<SupportContact, 'id' | 'createdAt'>) => void;
  onRemoveContact: (id: string) => void;
  onToggleNoContact: (selected: boolean) => void;
}

export function SupportCircleManager({
  contacts,
  noContactSelected,
  onAddContact,
  onRemoveContact,
  onToggleNoContact,
}: SupportCircleManagerProps) {
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [relationship, setRelationship] = useState<SupportRelationship>('Close Friend');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contactInfo.trim()) {
      setFormError('Please enter both a name and contact info (phone or email).');
      return;
    }
    setFormError(null);
    onAddContact({
      name: name.trim(),
      contactInfo: contactInfo.trim(),
      relationship,
    });
    setName('');
    setContactInfo('');
    setRelationship('Close Friend');
  };

  return (
    <div className="space-y-5">
      {/* Add Contact Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E2E6F3] bg-white p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1ECFE] text-[#6D48B5]">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#1B1F2E]">Add a trusted person</h3>
            <p className="text-xs text-[#5A6278]">
              PulseBridge never messages anyone automatically — you stay in control.
            </p>
          </div>
        </div>

        {formError && (
          <p role="alert" className="rounded-xl bg-[#FCEBF3] px-3 py-2 text-xs font-medium text-[#942958]">
            {formError}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="sc-name" className="block text-xs font-semibold text-[#1B1F2E]">
              Name
            </label>
            <input
              id="sc-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Riya Sharma"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E6F3] bg-[#F6F8FC]/60 px-3 py-2 text-sm text-[#1B1F2E]"
            />
          </div>

          <div>
            <label htmlFor="sc-contact" className="block text-xs font-semibold text-[#1B1F2E]">
              Contact info (email or phone)
            </label>
            <input
              id="sc-contact"
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="e.g., riya@campus.edu"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E6F3] bg-[#F6F8FC]/60 px-3 py-2 text-sm text-[#1B1F2E]"
            />
          </div>

          <div>
            <label htmlFor="sc-relationship" className="block text-xs font-semibold text-[#1B1F2E]">
              Relationship
            </label>
            <select
              id="sc-relationship"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value as SupportRelationship)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E6F3] bg-[#F6F8FC]/60 px-3 py-2 text-sm text-[#1B1F2E]"
            >
              {RELATIONSHIPS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#6D48B5] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#543496]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add to Support Circle</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleNoContact(!noContactSelected)}
            aria-pressed={noContactSelected}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
              noContactSelected
                ? 'border-[#27856B] bg-[#E7F7F1] text-[#1B1F2E]'
                : 'border-[#E2E6F3] bg-white text-[#5A6278] hover:bg-[#F1ECFE]/60 hover:text-[#1B1F2E]'
            }`}
          >
            <UserCheck className="h-4 w-4 text-[#27856B]" aria-hidden="true" />
            <span>I don&apos;t have anyone to add right now</span>
          </button>
        </div>
      </form>

      {/* No contact selected reassurance */}
      {noContactSelected && contacts.length === 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#27856B]/30 bg-[#E7F7F1] p-4 text-sm text-[#1B1F2E]"
        >
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#27856B]" aria-hidden="true" />
          <div>
            <p className="font-semibold">No personal contact added — that&apos;s completely okay.</p>
            <p className="mt-0.5 text-xs text-[#5A6278]">
              PulseBridge works fully without a personal contact. Campus advisors, Peer Pods, and 24/7
              resources remain available anytime, and you can add someone later if you want.
            </p>
          </div>
        </div>
      )}

      {/* Existing contacts */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[#5A6278]">
            Your Support Circle ({contacts.length})
          </h3>
        </div>

        {contacts.length === 0 && !noContactSelected ? (
          <div className="rounded-2xl border border-dashed border-[#E2E6F3] bg-white p-5 text-center text-sm text-[#5A6278]">
            No contacts added yet. Add someone you trust above, or choose &ldquo;I don&apos;t have
            anyone to add right now.&rdquo;
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {contacts.map((person) => (
              <div
                key={person.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E2E6F3] bg-white p-4 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E9F2FE] text-[#346CB0]">
                    <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#1B1F2E]">{person.name}</p>
                    <span className="mt-0.5 inline-block rounded-full bg-[#F1ECFE] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D48B5]">
                      {person.relationship}
                    </span>
                    <p className="mt-1 text-xs text-[#5A6278]">{person.contactInfo}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveContact(person.id)}
                  aria-label={`Remove ${person.name} from Support Circle`}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#E2E6F3] text-[#5A6278] transition hover:border-[#942958] hover:bg-[#FCEBF3] hover:text-[#942958]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
