import type { ReactNode } from 'react';
import {
  BookOpen,
  CalendarCheck,
  FileText,
  Home,
  LifeBuoy,
  LogOut,
  MessageCircleHeart,
  ReceiptText,
  Settings,
  ShieldCheck,
  SmilePlus,
  TrendingUp,
  Users,
  Wind,
} from 'lucide-react';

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
  onSelectTab: (tab: StudentTab) => void;
  onLogout: () => void;
  children: ReactNode;
}

const PRIMARY_NAV: Array<{ id: StudentTab; label: string; icon: typeof Home }> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'companion', label: 'AI Companion', icon: MessageCircleHeart },
  { id: 'mood', label: 'Mood Tracker', icon: SmilePlus },
  { id: 'progress', label: 'My Progress', icon: TrendingUp },
  { id: 'support-circle', label: 'Support Circle', icon: Users },
  { id: 'appointments', label: 'Appointments', icon: CalendarCheck },
  { id: 'toolkit', label: 'Calm Toolkit', icon: Wind },
  { id: 'resources', label: 'Resource Hub', icon: BookOpen },
];

const CONSENT_NAV: Array<{ id: StudentTab; label: string; icon: typeof Home }> = [
  { id: 'care-card', label: 'Care Card', icon: FileText },
  { id: 'trust-receipt', label: 'Trust Receipt', icon: ReceiptText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function StudentLayout({
  studentName,
  activeTab,
  supportTier = 1,
  onSelectTab,
  onLogout,
  children,
}: StudentLayoutProps) {
  const allNav = [...PRIMARY_NAV, ...CONSENT_NAV];

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#1B1F2E]">
      {/* Shared Student Header */}
      <header className="sticky top-0 z-20 border-b border-[#E2E6F3] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6D48B5] to-[#346CB0] text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-student-display text-xl leading-none text-[#1B1F2E]">
                  PulseBridge
                </span>
                <span
                  className={`hidden sm:inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    supportTier === 2
                      ? 'bg-[#FCEBF3] text-[#942958]'
                      : 'bg-[#E7F7F1] text-[#27856B]'
                  }`}
                >
                  Tier {supportTier}
                </span>
              </div>
              <p className="text-xs text-[#5A6278]">Signed in as {studentName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('urgent-help')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#942958]/40 bg-[#FCEBF3] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#942958] transition hover:bg-[#f9dce9]"
            >
              <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Urgent Help</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E2E6F3] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#5A6278] transition hover:bg-[#F1ECFE] hover:text-[#1B1F2E]"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Switch Role</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Student navigation"
          className="hidden w-64 shrink-0 border-r border-[#E2E6F3] bg-white/80 p-4 lg:block"
        >
          <div className="space-y-6">
            <div>
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#5A6278]">
                Wellbeing Space
              </p>
              <nav className="mt-2 space-y-1">
                {PRIMARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium transition-colors ${
                        isSelected
                          ? 'bg-[#F1ECFE] font-semibold text-[#6D48B5] shadow-2xs'
                          : 'text-[#1B1F2E] hover:bg-[#E9F2FE]/70'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-[#E2E6F3] pt-4">
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#5A6278]">
                Consent &amp; Controls
              </p>
              <nav className="mt-2 space-y-1">
                {CONSENT_NAV.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium transition-colors ${
                        isSelected
                          ? 'bg-[#F1ECFE] font-semibold text-[#6D48B5] shadow-2xs'
                          : 'text-[#1B1F2E] hover:bg-[#E9F2FE]/70'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </aside>

        {/* Mobile / Tablet Scrollable Sub Navigation */}
        <nav
          aria-label="Student mobile navigation"
          className="flex gap-1.5 overflow-x-auto border-b border-[#E2E6F3] bg-white px-3 py-2 lg:hidden"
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
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium ${
                  isSelected
                    ? 'bg-[#F1ECFE] font-semibold text-[#6D48B5]'
                    : 'text-[#5A6278] hover:bg-[#E9F2FE]/60'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>
    </div>
  );
}
