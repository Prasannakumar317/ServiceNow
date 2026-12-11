import { AlertTriangle, CalendarCheck, CheckCircle2, Clock, ShieldOff } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case 'New':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E0D8E6] bg-white px-2.5 py-1 text-xs font-medium text-[#19151D]">
          <Clock className="h-3.5 w-3.5 text-[#61289E]" aria-hidden="true" />
          <span>New</span>
        </span>
      );
    case 'Contact scheduled':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#61289E]/30 bg-[#F2ECFB] px-2.5 py-1 text-xs font-medium text-[#19151D]">
          <CalendarCheck className="h-3.5 w-3.5 text-[#61289E]" aria-hidden="true" />
          <span>Contact scheduled</span>
        </span>
      );
    case 'Closed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E0D8E6] bg-[#F7F5F9] px-2.5 py-1 text-xs font-medium text-[#554D5B]">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#554D5B]" aria-hidden="true" />
          <span>Closed</span>
        </span>
      );
    case 'Revoked':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#80244F] bg-[#FCE8F2] px-2.5 py-1 text-xs font-semibold text-[#80244F]">
          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Revoked</span>
        </span>
      );
    case 'Tier 2':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#80244F]/40 bg-[#FCE8F2] px-2.5 py-1 text-xs font-semibold text-[#80244F]">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tier 2 check-in</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E0D8E6] bg-[#F2ECFB] px-2.5 py-1 text-xs font-medium text-[#19151D]">
          <span>{status}</span>
        </span>
      );
  }
}
