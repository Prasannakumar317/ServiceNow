import { useEffect, useState } from 'react';
import { PresenterDrawer } from './components/PresenterDrawer';
import { StudentLayout, type StudentTab } from './components/StudentLayout';
import {
  fetchActiveSession,
  fetchDemoPersonas,
  fetchStudentTimeline,
  getStoredToken,
  resetDemoState,
  switchDemoPersona,
} from './lib/api';
import { CareCardWizardPage } from './pages/CareCardWizardPage';
import { StaffQueuePage } from './pages/StaffQueuePage';
import { StudentTodayPage } from './pages/StudentTodayPage';
import { TrustReceiptPage } from './pages/TrustReceiptPage';
import { UrgentHelpPage } from './pages/UrgentHelpPage';
import type { DemoPersona, SessionInfo, TimelineResponse } from './types';

function resolveInitialPersonaFromQuery(): string {
  const params = new URLSearchParams(window.location.search);
  const p = params.get('persona');
  const map: Record<string, string> = {
    student: 'student_maya',
    maya: 'student_maya',
    liam: 'student_liam',
    advising: 'staff_advising',
    academic_advising: 'staff_advising',
    counseling: 'staff_counseling',
    finaid: 'staff_finaid',
    financial_aid: 'staff_finaid',
    peer: 'staff_peer',
    peer_pod: 'staff_peer',
  };
  if (p && map[p]) return map[p];
  if (p && (p.startsWith('student_') || p.startsWith('staff_'))) return p;
  return 'student_maya';
}

function resolveInitialDayFromQuery(): number {
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get('day'));
  if (Number.isInteger(raw) && raw >= 1 && raw <= 7) {
    return raw;
  }
  return 5;
}

export function App() {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [personas, setPersonas] = useState<DemoPersona[]>([]);
  const [selectedDay, setSelectedDay] = useState<number>(resolveInitialDayFromQuery);
  const [activeTab, setActiveTab] = useState<StudentTab>('today');
  const [careCardTimeline, setCareCardTimeline] = useState<TimelineResponse | null>(null);
  const [receiptAnnouncement, setReceiptAnnouncement] = useState<string | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [personaList] = await Promise.all([fetchDemoPersonas()]);
        if (!active) return;
        setPersonas(personaList);

        const params = new URLSearchParams(window.location.search);
        const queryPersona = params.get('persona');
        const existingToken = getStoredToken();

        if (existingToken && !queryPersona) {
          try {
            const activeSess = await fetchActiveSession();
            if (active) setSession(activeSess);
            return;
          } catch {
            // Fall through to seeded persona switch
          }
        }

        const targetPersona = resolveInitialPersonaFromQuery();
        const switched = await switchDemoPersona(targetPersona);
        if (active) setSession(switched);
      } catch (err) {
        if (active) {
          setBootError(
            err instanceof Error
              ? err.message
              : 'Unable to reach PulseBridge API server.'
          );
        }
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleSwitchPersona = async (personaKey: string) => {
    setBusy(true);
    try {
      const next = await switchDemoPersona(personaKey);
      setSession(next);
      setActiveTab('today');
      setCareCardTimeline(null);
      setReceiptAnnouncement(null);
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setBusy(true);
    try {
      await resetDemoState();
      const refreshed = await switchDemoPersona(session?.persona_key ?? 'student_maya');
      setSession(refreshed);
      setSelectedDay(5);
      setActiveTab('today');
      setCareCardTimeline(null);
      setReceiptAnnouncement(null);
    } finally {
      setBusy(false);
    }
  };

  const handleOpenCareCardTab = async (tl?: TimelineResponse) => {
    if (tl) {
      setCareCardTimeline(tl);
    } else if (!careCardTimeline && session?.role === 'student') {
      try {
        const fetched = await fetchStudentTimeline(selectedDay);
        setCareCardTimeline(fetched);
      } catch {
        // ignore; wizard still works with null timeline fallback
      }
    }
    setActiveTab('care-card');
  };

  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6 text-[#19151D]">
        <div className="max-w-md rounded-2xl border border-[#80244F] bg-[#FCE8F2] p-6">
          <h1 className="font-student-display text-2xl">PulseBridge Server Unavailable</h1>
          <p className="mt-2 text-sm">{bootError}</p>
          <p className="mt-2 text-xs text-[#554D5B]">
            Ensure the FastAPI backend is running on port 8000 and refresh the page.
          </p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#554D5B]">
        Starting PulseBridge session…
      </div>
    );
  }

  return (
    <>
      {session.role === 'staff' ? (
        <StaffQueuePage session={session} />
      ) : (
        <StudentLayout
          studentName={session.display_name}
          activeTab={activeTab}
          onSelectTab={(tab) => {
            if (tab === 'care-card') {
              handleOpenCareCardTab();
            } else {
              setActiveTab(tab);
            }
          }}
        >
          {activeTab === 'today' && (
            <StudentTodayPage
              session={session}
              selectedDay={selectedDay}
              onOpenCareCard={(tl) => handleOpenCareCardTab(tl)}
              onOpenTrustReceipt={() => setActiveTab('trust-receipt')}
              onOpenUrgentHelp={() => setActiveTab('urgent-help')}
            />
          )}

          {activeTab === 'care-card' && (
            <CareCardWizardPage
              timeline={careCardTimeline}
              onCancel={() => setActiveTab('today')}
              onSharedSuccess={(msg) => {
                setReceiptAnnouncement(msg);
                setActiveTab('trust-receipt');
              }}
            />
          )}

          {activeTab === 'trust-receipt' && (
            <TrustReceiptPage
              session={session}
              initialAnnouncement={receiptAnnouncement}
              onStartCareCard={() => handleOpenCareCardTab()}
            />
          )}

          {activeTab === 'urgent-help' && (
            <UrgentHelpPage
              session={session}
              onBackToToday={() => setActiveTab('today')}
            />
          )}
        </StudentLayout>
      )}

      <PresenterDrawer
        session={session}
        personas={personas}
        selectedDay={selectedDay}
        onChangeDay={setSelectedDay}
        onSwitchPersona={handleSwitchPersona}
        onTriggerUrgentScenario={() => setActiveTab('urgent-help')}
        onResetDemo={handleResetDemo}
        busy={busy}
      />
    </>
  );
}

export default App;
