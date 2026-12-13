import type { ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  FileText,
  Home,
  LifeBuoy,
  LogOut,
  MessageCircleHeart,
  ReceiptText,
  Settings,
  SmilePlus,
  TrendingUp,
  Users,
  Wind,
} from 'lucide-react';
import { NotificationCenter } from './NotificationCenter';
import { PulseBridgeLogo } from './PulseBridgeLogo';
import type { SimulatedNotification } from '../types';

export type StudentTab =
  | 'dashboard'
  | 'companion'
  | 'mood'
  | 'progress'
  | 'support-circle'
  | 'appointments'
  | 'toolkit'
  | 'resources'
  | 'care-card'
  | 'trust-receipt'
  | 'settings'
  | 'urgent-help';

interface StudentLayoutProps {
  studentName: string;
  activeTab: StudentTab;
  supportTier?: number;
  notifications?: SimulatedNotification[];
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onClearNotifications?: () => void;
  onSimulateNotification?: (type: SimulatedNotification['type']) => void;
  onSelectTab: (tab: StudentTab) => void;
  onBackToHome?: () => void;
  onLogout: () => void;
  children: ReactNode;
}

const SPACE_NAV: Array<{ id: StudentTab; label: string; icon: typeof Home }> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'companion', label: 'AI Companion', icon: MessageCircleHeart },
  { id: 'mood', label: 'Mood Tracker', icon: SmilePlus },
  { id: 'progress', label: 'My Progress', icon: TrendingUp },
  { id: 'toolkit', label: 'Calm Toolkit', icon: Wind },
  { id: 'resources', label: 'Resource Hub', icon: BookOpen },
];

const PRIVACY_SUPPORT_NAV: Array<{ id: StudentTab; label: string; icon: typeof Home }> = [
  { id: 'care-card', label: 'Care Card', icon: FileText },
  { id: 'trust-receipt', label: 'Trust Receipt', icon: ReceiptText },
  { id: 'support-circle', label: 'Support Circle', icon: Users },
  { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function StudentLayout({
  studentName,
  activeTab,
  supportTier = 1,
  notifications = [],
  onMarkNotificationRead = () => {},
  onMarkAllNotificationsRead = () => {},
  onClearNotifications = () => {},
  onSimulateNotification,
  onSelectTab,
  onBackToHome,
  onLogout,
  children,
}: StudentLayoutProps) {
  const allNav = [...SPACE_NAV, ...PRIVACY_SUPPORT_NAV];

  return (
    <div className="min-h-screen bg-[#FAF9FC] text-[#303344]">
      {/* Fixed/Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-[68px] border-b border-[#EAE7F2] bg-[#FFFFFF]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {onBackToHome ? (
              <button
                type="button"
                onClick={onBackToHome}
                className="text-left focus:outline-none hover:opacity-85 transition-opacity"
                title="Back to PulseBridge Home"
              >
                <PulseBridgeLogo size="sm" />
              </button>
            ) : (
              <PulseBridgeLogo size="sm" />
            )}
            <div className="hidden sm:flex items-center gap-2.5 border-l border-[#EAE7F2] pl-3">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  supportTier === 3
                    ? 'bg-[#FBEFF3] text-[#A34B69] border border-[#EBCBD9]'
                    : supportTier === 2
                      ? 'bg-[#FFF9E6] text-[#7D6628] border border-[#EDE1BA]'
                      : 'bg-[#EAF2EB] text-[#4E745E] border border-[#D4E6D7]'
                }`}
              >
                Tier {supportTier}
              </span>
              <p className="text-xs font-medium text-[#5C6073]">Signed in as {studentName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-3.5 text-xs font-medium text-[#5C6073] transition hover:bg-[#EBE6F8]/70 hover:text-[#655296]"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Home</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelectTab('urgent-help')}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EBCBD9] bg-[#FBEFF3] px-3.5 text-xs font-semibold text-[#A34B69] transition hover:bg-[#F5DFEA]"
            >
              <LifeBuoy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Urgent Help</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#5C6073] transition hover:bg-[#EBE6F8]/60 hover:text-[#303344]"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Switch Role</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* True Fixed Non-Scrollable Desktop Sidebar */}
        <aside
          aria-label="Student navigation"
          className="hidden lg:sticky lg:top-[68px] lg:z-30 lg:flex lg:h-[calc(100vh-68px)] lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:overflow-visible border-r border-[#EAE7F2] bg-[#FFFFFF] px-4 py-4"
        >
          <div className="space-y-4">
            <div>
              <p className="px-3 text-[10.5px] font-bold uppercase tracking-wider text-[#8C8FA3]">
                Space
              </p>
              <nav className="mt-1.5 space-y-0.5">
                {SPACE_NAV.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13.5px] font-medium transition-all ${
                        isSelected
                          ? 'border border-[#D8CCF5] bg-[#EBE6F8]/85 font-semibold text-[#655296] shadow-2xs'
                          : 'border border-transparent text-[#303344] hover:bg-[#FFF9E6]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${isSelected ? 'text-[#7663A8]' : 'text-[#7B7F93]'}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-[#EAE7F2] pt-3.5">
              <p className="px-3 text-[10.5px] font-bold uppercase tracking-wider text-[#8C8FA3]">
                Privacy &amp; Support
              </p>
              <nav className="mt-1.5 space-y-0.5">
                {PRIVACY_SUPPORT_NAV.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13.5px] font-medium transition-all ${
                        isSelected
                          ? 'border border-[#D8CCF5] bg-[#EBE6F8]/85 font-semibold text-[#655296] shadow-2xs'
                          : 'border border-transparent text-[#303344] hover:bg-[#FFF9E6]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${isSelected ? 'text-[#7663A8]' : 'text-[#7B7F93]'}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Quiet Notifications Drawer Pinned at Bottom of Fixed Sidebar */}
          <div className="border-t border-[#EAE7F2] pt-3">
            <NotificationCenter
              quiet
              audience="student"
              notifications={notifications}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
              onClearAll={onClearNotifications}
              onSimulateEvent={onSimulateNotification}
            />
          </div>
        </aside>

        {/* Mobile / Tablet Scrollable Sub Navigation */}
        <nav
          aria-label="Student mobile navigation"
          className="flex gap-1.5 overflow-x-auto border-b border-[#EAE7F2] bg-[#FFFFFF] px-3 py-2 lg:hidden"
        >
          {allNav.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isSelected ? 'page' : undefined}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium ${
                  isSelected
                    ? 'border border-[#D8CCF5] bg-[#EBE6F8] font-semibold text-[#655296]'
                    : 'text-[#5C6073] hover:bg-[#FFF9E6]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 px-4 py-6 pb-20 sm:px-7 lg:px-9 lg:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
