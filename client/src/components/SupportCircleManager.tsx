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
        className="rounded-2xl border border-[#EAE7F2] bg-white p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBE6F8] text-[#7663A8]">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#303344]">Add a trusted person</h3>
            <p className="text-xs text-[#5C6073]">
              PulseBridge never messages anyone automatically — you stay in control.
            </p>
          </div>
        </div>

        {formError && (
          <p role="alert" className="rounded-xl bg-[#FBEFF3] px-3 py-2 text-xs font-medium text-[#A34B69]">
            {formError}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="sc-name" className="block text-xs font-semibold text-[#303344]">
              Name
            </label>
            <input
              id="sc-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Riya Sharma"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9F6]/60 px-3 py-2 text-sm text-[#303344]"
            />
          </div>

          <div>
            <label htmlFor="sc-contact" className="block text-xs font-semibold text-[#303344]">
              Contact info (email or phone)
            </label>
            <input
              id="sc-contact"
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="e.g., riya@campus.edu"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9F6]/60 px-3 py-2 text-sm text-[#303344]"
            />
          </div>

          <div>
            <label htmlFor="sc-relationship" className="block text-xs font-semibold text-[#303344]">
              Relationship
            </label>
            <select
              id="sc-relationship"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value as SupportRelationship)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9F6]/60 px-3 py-2 text-sm text-[#303344]"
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
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7663A8] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#655296]"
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
                ? 'border-[#4E745E] bg-[#EAF2EB] text-[#303344]'
                : 'border-[#EAE7F2] bg-white text-[#5C6073] hover:bg-[#EBE6F8]/60 hover:text-[#303344]'
            }`}
          >
            <UserCheck className="h-4 w-4 text-[#4E745E]" aria-hidden="true" />
            <span>I don&apos;t have anyone to add right now</span>
          </button>
        </div>
      </form>

      {/* No contact selected reassurance */}
      {noContactSelected && contacts.length === 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#4E745E]/30 bg-[#EAF2EB] p-4 text-sm text-[#303344]"
        >
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#4E745E]" aria-hidden="true" />
          <div>
            <p className="font-semibold">No personal contact added — that&apos;s completely okay.</p>
            <p className="mt-0.5 text-xs text-[#5C6073]">
              PulseBridge works fully without a personal contact. Campus advisors, Peer Pods, and 24/7
              resources remain available anytime, and you can add someone later if you want.
            </p>
          </div>
        </div>
      )}

      {/* Existing contacts */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[#5C6073]">
            Your Support Circle ({contacts.length})
          </h3>
        </div>

        {contacts.length === 0 && !noContactSelected ? (
          <div className="rounded-2xl border border-dashed border-[#EAE7F2] bg-white p-5 text-center text-sm text-[#5C6073]">
            No contacts added yet. Add someone you trust above, or choose &ldquo;I don&apos;t have
            anyone to add right now.&rdquo;
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {contacts.map((person) => (
              <div
                key={person.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#EAE7F2] bg-white p-4 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9E6] text-[#5F7594]">
                    <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#303344]">{person.name}</p>
                    <span className="mt-0.5 inline-block rounded-full bg-[#EBE6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#7663A8]">
                      {person.relationship}
                    </span>
                    <p className="mt-1 text-xs text-[#5C6073]">{person.contactInfo}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveContact(person.id)}
                  aria-label={`Remove ${person.name} from Support Circle`}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#EAE7F2] text-[#5C6073] transition hover:border-[#A34B69] hover:bg-[#FBEFF3] hover:text-[#A34B69]"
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
