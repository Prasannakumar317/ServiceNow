import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarCheck,
  Check,
  CheckCheck,
  FileHeart,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { NotificationAudience, SimulatedNotification } from '../types';

interface NotificationCenterProps {
  audience: NotificationAudience;
  notifications: SimulatedNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onSimulateEvent?: (type: SimulatedNotification['type']) => void;
  quiet?: boolean;
}

function iconForType(type: SimulatedNotification['type']) {
  switch (type) {
    case 'referral_received':
      return { Icon: FileHeart, bg: 'bg-[#EDE7FA]', text: 'text-[#6B54A8]' };
    case 'appointment_scheduled':
      return { Icon: CalendarCheck, bg: 'bg-[#FFF6D6]', text: 'text-[#7A6218]' };
    case 'tier3_alert_created':
      return { Icon: AlertTriangle, bg: 'bg-[#F9ECEF]', text: 'text-[#9E475A]' };
    case 'welfare_acknowledged':
      return { Icon: ShieldCheck, bg: 'bg-[#EAF2EB]', text: 'text-[#4E745E]' };
  }
}

export function NotificationCenter({
  audience,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onSimulateEvent,
  quiet = false,
}: NotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const [showAllRoles, setShowAllRoles] = useState(false);

  const relevant = showAllRoles
    ? notifications
    : notifications.filter((n) => n.audiences.includes(audience));
  const unreadCount = relevant.filter((n) => !n.read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Notifications (${unreadCount} unread)`}
        className={
          quiet
            ? 'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border border-[#ECE8F5] bg-[#FAF9FD] px-3.5 py-2 text-xs font-medium text-[#5C6073] transition hover:bg-[#EDE7FA]/60 hover:text-[#6B54A8]'
            : 'relative inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#ECE8F5] bg-white px-3 py-2 text-xs font-semibold text-[#303344] transition hover:bg-[#EDE7FA]'
        }
      >
        <span className="inline-flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#6B54A8]" aria-hidden="true" />
          <span className={quiet ? 'inline' : 'hidden sm:inline'}>Notifications</span>
        </span>
        {unreadCount > 0 && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#EDE7FA] px-1.5 text-[11px] font-semibold text-[#6B54A8]">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notification Center"
          className={
            quiet
              ? 'fixed inset-x-3 bottom-16 z-50 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-3xl border border-[#ECE8F5] bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:left-0 sm:bottom-12 sm:w-96'
              : 'fixed inset-x-3 top-16 z-50 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-3xl border border-[#ECE8F5] bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96'
          }
        >
          <div className="flex items-center justify-between border-b border-[#ECE8F5] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#303344]">Notification Center</h2>
              <p className="text-[11px] text-[#5C6073]">
                Recent care &amp; consent updates
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#5C6073] hover:bg-[#EBE6F8]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Filter & Bulk Actions */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setShowAllRoles((v) => !v)}
              className="font-semibold text-[#7663A8] hover:underline"
            >
              {showAllRoles ? 'Showing all roles' : 'Filtered to this role'}
            </button>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 font-semibold text-[#4E745E] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mark all read</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="inline-flex items-center gap-1 font-medium text-[#5C6073] hover:text-[#A34B69]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Notification List */}
          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-0.5">
            {relevant.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6073]">
                No notifications for this view right now.
              </p>
            ) : (
              relevant.map((item) => {
                const { Icon, bg, text } = iconForType(item.type);
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-3 transition ${
                      item.read
                        ? 'border-[#EAE7F2] bg-[#FAF9F6]/70'
                        : 'border-[#7663A8]/30 bg-[#EBE6F8]/45'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${bg} ${text}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#303344]">{item.title}</p>
                          <span className="shrink-0 text-[10px] text-[#5C6073]">
                            {item.timestamp}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs leading-snug text-[#5C6073]">
                          {item.message}
                        </p>
                      </div>
                    </div>
                    {!item.read && (
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => onMarkRead(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#7663A8] shadow-2xs hover:bg-[#EBE6F8]"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Mark read</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Demo Trigger Buttons */}
          {onSimulateEvent && (
            <div className="mt-3 border-t border-[#EAE7F2] pt-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#5C6073]">
                Simulate Notification Event
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSimulateEvent('referral_received')}
                  className="rounded-lg border border-[#EAE7F2] bg-[#FAF9F6] px-2 py-1.5 text-left text-[11px] font-medium text-[#303344] hover:bg-[#EBE6F8]"
                >
                  + Referral received
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateEvent('appointment_scheduled')}
                  className="rounded-lg border border-[#EAE7F2] bg-[#FAF9F6] px-2 py-1.5 text-left text-[11px] font-medium text-[#303344] hover:bg-[#FFF9E6]"
                >
                  + Slot scheduled
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateEvent('tier3_alert_created')}
                  className="rounded-lg border border-[#EAE7F2] bg-[#FAF9F6] px-2 py-1.5 text-left text-[11px] font-medium text-[#303344] hover:bg-[#FBEFF3]"
                >
                  + Tier 3 alert
                </button>
                <button
                  type="button"
                  onClick={() => onSimulateEvent('welfare_acknowledged')}
                  className="rounded-lg border border-[#EAE7F2] bg-[#FAF9F6] px-2 py-1.5 text-left text-[11px] font-medium text-[#303344] hover:bg-[#EAF2EB]"
                >
                  + Alert acknowledged
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
