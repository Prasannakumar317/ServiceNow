import { AlertTriangle, CalendarCheck, CheckCircle2, Clock, ShieldOff } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case 'New':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-white px-2.5 py-1 text-xs font-medium text-[#303344]">
          <Clock className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
          <span>New</span>
        </span>
      );
    case 'Contact scheduled':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7663A8]/30 bg-[#EBE6F8] px-2.5 py-1 text-xs font-medium text-[#303344]">
          <CalendarCheck className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
          <span>Contact scheduled</span>
        </span>
      );
    case 'Closed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#5C6073]">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#5C6073]" aria-hidden="true" />
          <span>Closed</span>
        </span>
      );
    case 'Revoked':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A34B69] bg-[#FBEFF3] px-2.5 py-1 text-xs font-semibold text-[#A34B69]">
          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Revoked</span>
        </span>
      );
    case 'Tier 2':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A34B69]/40 bg-[#FBEFF3] px-2.5 py-1 text-xs font-semibold text-[#A34B69]">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tier 2 check-in</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#EBE6F8] px-2.5 py-1 text-xs font-medium text-[#303344]">
          <span>{status}</span>
        </span>
      );
  }
}
