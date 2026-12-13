import { useMemo, useState } from 'react';
import { Bookmark, BookOpen, FileText, LifeBuoy, Search } from 'lucide-react';
import type { AdminManagedResource } from '../types';

interface ResourceItem {
  id: string;
  title: string;
  category: 'Academic' | 'Counseling' | 'Financial' | 'Peer' | 'Urgent';
  summary: string;
  availability: string;
  actionType: 'care-card' | 'urgent-help' | 'toolkit';
  actionLabel: string;
}

const RESOURCES: ResourceItem[] = [
  {
    id: 'res-1',
    title: 'Academic Advising — Deadline & Workload Triage',
    category: 'Academic',
    summary:
      '15–30 minute planning sessions to map competing assignments and request structured instructor flexibility.',
    availability: 'Mon–Fri · Same/Next-day slots',
    actionType: 'care-card',
    actionLabel: 'Request via Care Card',
  },
  {
    id: 'res-2',
    title: 'Campus Counseling — Brief Wellness Intake',
    category: 'Counseling',
    summary:
      'Confidential short-term support for sleep disruption, burnout, anxiety, or sustained overwhelm.',
    availability: 'Mon–Fri · Video or Care Suite 102',
    actionType: 'care-card',
    actionLabel: 'Share Care Card',
  },
  {
    id: 'res-3',
    title: 'Financial Aid — Emergency Micro-Grants & Tuition Options',
    category: 'Financial',
    summary:
      'Low-friction short-term aid reviews for rent, groceries, textbooks, or sudden financial strain.',
    availability: 'Mon–Fri · Aid Drop-In Desk',
    actionType: 'care-card',
    actionLabel: 'Connect via Care Card',
  },
  {
    id: 'res-4',
    title: 'Peer Support Pods — Low-Pressure Study & Check-In Circles',
    category: 'Peer',
    summary:
      'Small student-led accountability and connection sessions with zero clinical labels.',
    availability: 'Daily · Peer Commons / Chat',
    actionType: 'care-card',
    actionLabel: 'Join Peer Pod',
  },
  {
    id: 'res-5',
    title: '2-Minute Grounding & Sleep Reset Guides',
    category: 'Counseling',
    summary:
      'Self-guided 4-7-8 breathing, 5-4-3-2-1 grounding, and late-night brain dump resets.',
    availability: 'Always available on-device',
    actionType: 'toolkit',
    actionLabel: 'Open Calm Toolkit',
  },
  {
    id: 'res-6',
    title: '24/7 Human Crisis Support (988 & Crisis Text Line)',
    category: 'Urgent',
    summary:
      'Immediate human support without scores, forms, or Care Cards. PulseBridge never triggers automatic calls.',
    availability: '24/7 external public support',
    actionType: 'urgent-help',
    actionLabel: 'Open Urgent Help',
  },
];

interface ResourceHubPageProps {
  savedResourceIds: string[];
  adminResources?: AdminManagedResource[];
  onToggleSave: (id: string) => void;
  onOpenCareCard: () => void;
  onOpenUrgentHelp: () => void;
  onOpenToolkit: () => void;
}

export function ResourceHubPage({
  savedResourceIds,
  adminResources = [],
  onToggleSave,
  onOpenCareCard,
  onOpenUrgentHelp,
  onOpenToolkit,
}: ResourceHubPageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ResourceItem['category']>('All');

  const allResources = useMemo(() => {
    const customPublished: ResourceItem[] = adminResources
      .filter((r) => r.status === 'Published' && !['ar-1', 'ar-2', 'ar-3', 'ar-4'].includes(r.id))
      .map((r) => ({
        id: r.id,
        title: r.title,
        category:
          r.category === 'Clinical'
            ? 'Counseling'
            : r.category === 'Emergency'
              ? 'Urgent'
              : r.category === 'Financial'
                ? 'Financial'
                : 'Academic',
        summary: `Added by Campus Operations (${r.contact}).`,
        availability: r.availability,
        actionType: r.category === 'Emergency' ? 'urgent-help' : 'care-card',
        actionLabel: r.category === 'Emergency' ? 'Open Urgent Help' : 'Connect via Care Card',
      }));
    return [...customPublished, ...RESOURCES];
  }, [adminResources]);

  const filtered = useMemo(() => {
    return allResources.filter((item) => {
      const matchesCat = category === 'All' || item.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [allResources, query, category]);

  return (
    <div className="animate-pb-in space-y-6">
      <div>
        <h1 className="font-student-display text-3xl text-[#303344]">Resource Hub</h1>
        <p className="mt-1 text-sm text-[#5C6073]">
          Verified campus offices, self-guided resets, and 24/7 support options in one calm place.
        </p>
      </div>

      {/* Search + Category Filters */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[#EAE7F2] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6073]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search support by topic (sleep, deadlines, money, peer)…"
            className="min-h-[42px] w-full rounded-xl border border-[#EAE7F2] bg-[#FAF9F6] pl-10 pr-3 py-2 text-sm text-[#303344]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Academic', 'Counseling', 'Financial', 'Peer', 'Urgent'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className={`min-h-[38px] rounded-full border px-3 py-1 text-xs font-semibold ${
                category === cat
                  ? 'border-[#7663A8] bg-[#EBE6F8] text-[#7663A8]'
                  : 'border-[#EAE7F2] bg-white text-[#5C6073] hover:bg-[#FAF9F6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Resource Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#EAE7F2] bg-white p-8 text-center text-sm text-[#5C6073]">
          No resources matched &ldquo;{query}&rdquo;. Try clearing your search or switching category.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item) => {
          const isSaved = savedResourceIds.includes(item.id);
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-3xl border border-[#EAE7F2] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      item.category === 'Urgent'
                        ? 'bg-[#FBEFF3] text-[#A34B69]'
                        : item.category === 'Counseling'
                          ? 'bg-[#EAF2EB] text-[#4E745E]'
                          : 'bg-[#FFF9E6] text-[#5F7594]'
                    }`}
                  >
                    {item.category}
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleSave(item.id)}
                    aria-label={isSaved ? `Remove ${item.title} bookmark` : `Bookmark ${item.title}`}
                    aria-pressed={isSaved}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
                      isSaved
                        ? 'border-[#7663A8] bg-[#EBE6F8] text-[#7663A8]'
                        : 'border-[#EAE7F2] bg-white text-[#5C6073] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <h2 className="mt-3 text-base font-bold text-[#303344]">{item.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5C6073]">{item.summary}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE7F2] pt-3">
                <span className="text-xs font-medium text-[#5C6073]">{item.availability}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (item.actionType === 'care-card') onOpenCareCard();
                    else if (item.actionType === 'urgent-help') onOpenUrgentHelp();
                    else onOpenToolkit();
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                    item.actionType === 'urgent-help'
                      ? 'bg-[#FBEFF3] text-[#A34B69] hover:bg-[#F5DFEA]'
                      : 'bg-[#EBE6F8] text-[#7663A8] hover:bg-[#E0D8F4]'
                  }`}
                >
                  {item.actionType === 'urgent-help' ? (
                    <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : item.actionType === 'care-card' ? (
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{item.actionLabel}</span>
                </button>
              </div>
            </article>
          );
        })}
        </div>
      )}
    </div>
  );
}
