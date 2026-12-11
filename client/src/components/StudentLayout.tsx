import type { ReactNode } from 'react';
import {
  FileText,
  Home,
  LifeBuoy,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react';

export type StudentTab = 'today' | 'care-card' | 'trust-receipt' | 'urgent-help';

interface StudentLayoutProps {
  studentName: string;
  activeTab: StudentTab;
  onSelectTab: (tab: StudentTab) => void;
  children: ReactNode;
}

export function StudentLayout({
  studentName,
  activeTab,
  onSelectTab,
  children,
}: StudentLayoutProps) {
  const navItems: Array<{ id: StudentTab; label: string; icon: typeof Home }> = [
    { id: 'today', label: 'Today', icon: Home },
    { id: 'care-card', label: 'Care Card', icon: FileText },
    { id: 'trust-receipt', label: 'Trust Receipt', icon: ReceiptText },
  ];

  return (
    <div className="min-h-screen bg-white text-[#19151D]">
      {/* Shared Student Header */}
      <header className="sticky top-0 z-20 border-b border-[#E0D8E6] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2ECFB] text-[#61289E]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-student-display text-xl leading-none text-[#19151D]">
                PulseBridge
              </span>
              <p className="text-xs text-[#554D5B]">Signed in as {studentName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('urgent-help')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#80244F] bg-[#FCE8F2] px-3.5 py-2 text-sm font-semibold text-[#80244F] hover:bg-[#f9d7e8]"
          >
            <LifeBuoy className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Talk to a human now</span>
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col md:flex-row">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Student navigation"
          className="hidden w-56 shrink-0 border-r border-[#E0D8E6] p-4 md:block"
        >
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#F2ECFB] font-semibold text-[#61289E]'
                      : 'text-[#19151D] hover:bg-[#F2ECFB]/60'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Top/Sub Navigation */}
        <nav
          aria-label="Student mobile navigation"
          className="flex border-b border-[#E0D8E6] bg-white px-2 py-1.5 md:hidden"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isSelected ? 'page' : undefined}
                className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium ${
                  isSelected
                    ? 'bg-[#F2ECFB] font-semibold text-[#61289E]'
                    : 'text-[#554D5B] hover:bg-[#F2ECFB]/50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-12">
          {children}
        </main>
      </div>
    </div>
  );
}
