import { useState } from 'react';
import { CalendarCheck, CheckCircle2, FileText, Plus, XCircle } from 'lucide-react';
import type { LaneSlug, PrototypeAppointment, TrustReceipt } from '../types';

const AVAILABLE_DEMO_SLOTS: Array<{
  lane: LaneSlug;
  laneLabel: string;
  staffName: string;
  slotLabel: string;
}> = [
  {
    lane: 'academic_advising',
    laneLabel: 'Academic Advising',
    staffName: 'Jordan Alvarez',
    slotLabel: 'Tomorrow, 2:00 PM - 2:30 PM (Video Check-In)',
  },
  {
    lane: 'counseling',
    laneLabel: 'Counseling',
    staffName: 'Dr. Priya Nair',
    slotLabel: 'Tomorrow, 11:15 AM - 11:45 AM (Wellness Intake / Video)',
  },
  {
    lane: 'financial_aid',
    laneLabel: 'Financial Aid',
    staffName: 'Elena Brooks',
    slotLabel: 'Tomorrow, 1:00 PM - 1:30 PM (Aid Drop-In Desk)',
  },
  {
    lane: 'peer_pod',
    laneLabel: 'Peer Pod',
    staffName: 'Samira Chen',
    slotLabel: 'Tomorrow, 4:15 PM - 4:45 PM (Peer Commons / Chat)',
  },
];

interface AppointmentsPageProps {
  receipts: TrustReceipt[];
  appointments: PrototypeAppointment[];
  onBookMockAppointment: (appt: Omit<PrototypeAppointment, 'id'>) => void;
  onCancelMockAppointment: (id: string) => void;
  onOpenCareCard: () => void;
  onOpenTrustReceipt: () => void;
}

export function AppointmentsPage({
  receipts,
  appointments,
  onBookMockAppointment,
  onCancelMockAppointment,
  onOpenCareCard,
  onOpenTrustReceipt,
}: AppointmentsPageProps) {
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(0);
  const [notes, setNotes] = useState('');
  const [banner, setBanner] = useState<string | null>(null);

  const receiptAppts = receipts.flatMap((r) =>
    r.appointments.map((a) => ({
      id: `rec-${a.case_id}`,
      laneLabel: a.lane_label,
      staffName: a.staff_name,
      slotLabel: a.slot_label,
      status: a.status,
      source: 'Care Card Trust Receipt' as const,
    }))
  );

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    const slot = AVAILABLE_DEMO_SLOTS[selectedSlotIdx];
    onBookMockAppointment({
      lane: slot.lane,
      laneLabel: slot.laneLabel,
      staffName: slot.staffName,
      slotLabel: slot.slotLabel,
      status: 'Confirmed',
      notes: notes.trim() || undefined,
    });
    setNotes('');
    setBanner(`Booked ${slot.laneLabel} slot (${slot.slotLabel}).`);
  };

  return (
    <div className="animate-pb-in space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-student-display text-3xl text-[#1B1F2E]">Appointments</h1>
          <p className="mt-1 text-sm text-[#5A6278]">
            Manage confirmed first-contact slots and consented department check-ins.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenCareCard}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#6D48B5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#543496]"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share via Care Card</span>
          </button>
          <button
            type="button"
            onClick={onOpenTrustReceipt}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E2E6F3] bg-white px-4 py-2 text-xs font-semibold text-[#1B1F2E] hover:bg-[#F1ECFE]"
          >
            <span>Open Trust Receipt</span>
          </button>
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#27856B]/30 bg-[#E7F7F1] p-4 text-sm font-medium text-[#1B1F2E]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#27856B]" aria-hidden="true" />
          <span>{banner}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Book a Demo Slot */}
        <form
          onSubmit={handleBook}
          className="space-y-4 rounded-3xl border border-[#E2E6F3] bg-white p-5 shadow-xs lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F2FE] text-[#346CB0]">
              <Plus className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1B1F2E]">Quick Slot Booking</h2>
              <p className="text-xs text-[#5A6278]">Simulated first-contact availability</p>
            </div>
          </div>

          <div>
            <label htmlFor="appt-slot" className="block text-xs font-semibold text-[#1B1F2E]">
              Choose department &amp; time
            </label>
            <select
              id="appt-slot"
              value={selectedSlotIdx}
              onChange={(e) => setSelectedSlotIdx(Number(e.target.value))}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E6F3] bg-[#F6F8FC] px-3 py-2 text-sm text-[#1B1F2E]"
            >
              {AVAILABLE_DEMO_SLOTS.map((slot, idx) => (
                <option key={slot.slotLabel} value={idx}>
                  {slot.laneLabel} — {slot.slotLabel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="appt-note" className="block text-xs font-semibold text-[#1B1F2E]">
              Topic note (optional)
            </label>
            <input
              id="appt-note"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Plan two upcoming exam deadlines"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E6F3] bg-[#F6F8FC] px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#6D48B5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#543496]"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            <span>Confirm Demo Appointment</span>
          </button>
        </form>

        {/* Upcoming List */}
        <section className="space-y-3 rounded-3xl border border-[#E2E6F3] bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="text-base font-bold text-[#1B1F2E]">
            Scheduled Appointments ({receiptAppts.length + appointments.length})
          </h2>

          {receiptAppts.length === 0 && appointments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E2E6F3] bg-[#F6F8FC] p-6 text-center text-sm text-[#5A6278]">
              No appointments scheduled yet. Book a quick slot on the left or share a Care Card.
            </div>
          ) : (
            <div className="space-y-3">
              {receiptAppts.map((appt) => (
                <div
                  key={appt.id}
                  className="rounded-2xl border border-[#6D48B5]/25 bg-[#F1ECFE]/65 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1B1F2E]">{appt.laneLabel}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#27856B]">
                      {appt.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#1B1F2E]">{appt.slotLabel}</p>
                  <p className="mt-0.5 text-xs text-[#5A6278]">
                    Staff: {appt.staffName} · Source: {appt.source}
                  </p>
                </div>
              ))}

              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#E2E6F3] bg-[#F6F8FC] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#1B1F2E]">{appt.laneLabel}</span>
                      <span className="rounded-full bg-[#E7F7F1] px-2.5 py-0.5 text-xs font-semibold text-[#27856B]">
                        {appt.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#1B1F2E]">{appt.slotLabel}</p>
                    <p className="mt-0.5 text-xs text-[#5A6278]">With {appt.staffName}</p>
                    {appt.notes && (
                      <p className="mt-1 text-xs italic text-[#5A6278]">{appt.notes}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onCancelMockAppointment(appt.id)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E2E6F3] bg-white px-3 py-1.5 text-xs font-medium text-[#5A6278] hover:bg-[#FCEBF3] hover:text-[#942958]"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
