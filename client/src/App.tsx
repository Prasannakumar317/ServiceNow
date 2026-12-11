import { useCallback, useEffect, useState } from 'react';
import { PresenterDrawer } from './components/PresenterDrawer';
import { StudentLayout, type StudentTab } from './components/StudentLayout';
import {
  clearStoredToken,
  fetchDemoPersonas,
  fetchMyTrustReceipts,
  fetchStudentTimeline,
  fetchUrgentHelpOverview,
  resetDemoState,
  switchDemoPersona,
} from './lib/api';
import {
  loadPrototypeData,
  MOCK_PERSONAS,
  resetPrototypeData,
  savePrototypeData,
} from './lib/prototypeStore';
import { AICompanionPage } from './pages/AICompanionPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { CalmToolkitPage } from './pages/CalmToolkitPage';
import { CareCardWizardPage } from './pages/CareCardWizardPage';
import { LoginPage } from './pages/LoginPage';
import { MoodTrackerPage } from './pages/MoodTrackerPage';
import { MyProgressPage } from './pages/MyProgressPage';
import { ResourceHubPage } from './pages/ResourceHubPage';
import { SettingsPage } from './pages/SettingsPage';
import { StaffQueuePage } from './pages/StaffQueuePage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudentOnboardingPage } from './pages/StudentOnboardingPage';
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage';
import { SupportCirclePage } from './pages/SupportCirclePage';
import { TrustReceiptPage } from './pages/TrustReceiptPage';
import { UrgentHelpPage } from './pages/UrgentHelpPage';
import type {
  CrisisPlan,
  DemoPersona,
  DemoRoleId,
  LaneSlug,
  MoodEntry,
  MoodLevel,
  ProgressGoal,
  PrototypeAppointment,
  SessionInfo,
  StudentPrototypeData,
  SupportContact,
  TimelineResponse,
  TrustReceipt,
} from './types';

function resolveInitialPersonaFromQuery(): string | null {
  const params = new URLSearchParams(window.location.search);
  const p = params.get('persona');
  if (!p) return null;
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
  if (map[p]) return map[p];
  if (p.startsWith('student_') || p.startsWith('staff_')) return p;
  return null;
}

function resolveInitialDayFromQuery(): number {
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get('day'));
  if (Number.isInteger(raw) && raw >= 1 && raw <= 7) {
    return raw;
  }
  return 5;
}

type AppViewMode = 'login' | 'onboarding' | 'student' | 'staff' | 'super_admin';

export function App() {
  const [viewMode, setViewMode] = useState<AppViewMode>('login');
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [personas, setPersonas] = useState<DemoPersona[]>(MOCK_PERSONAS);
  const [selectedDay, setSelectedDay] = useState<number>(resolveInitialDayFromQuery);
  const [activeTab, setActiveTab] = useState<StudentTab>('dashboard');

  const [prototypeData, setPrototypeData] = useState<StudentPrototypeData>(() =>
    loadPrototypeData()
  );
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [receipts, setReceipts] = useState<TrustReceipt[]>([]);
  const [crisisPlan, setCrisisPlan] = useState<CrisisPlan | null>(null);
  const [careCardTimeline, setCareCardTimeline] = useState<TimelineResponse | null>(null);
  const [receiptAnnouncement, setReceiptAnnouncement] = useState<string | null>(null);
  const [pendingCompanionPrompt, setPendingCompanionPrompt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Persist local prototype state
  const updatePrototypeData = useCallback(
    (updater: (prev: StudentPrototypeData) => StudentPrototypeData) => {
      setPrototypeData((prev) => {
        const next = updater(prev);
        savePrototypeData(next);
        return next;
      });
    },
    []
  );

  // Boot personas and honor explicit ?persona= URL deep-links (for 2-tab demo)
  useEffect(() => {
    let active = true;
    async function init() {
      const list = await fetchDemoPersonas().catch(() => MOCK_PERSONAS);
      if (active) setPersonas(list);

      const queryPersona = resolveInitialPersonaFromQuery();
      if (queryPersona) {
        const switched = await switchDemoPersona(queryPersona);
        if (!active) return;
        setSession(switched);
        setViewMode(switched.role === 'staff' ? 'staff' : 'student');
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  // Load student timeline, Trust Receipts & crisis plan whenever student session/day/tab changes
  useEffect(() => {
    if (!session || session.role !== 'student') return;
    let active = true;
    Promise.all([
      fetchStudentTimeline(selectedDay),
      fetchMyTrustReceipts(),
      fetchUrgentHelpOverview(),
    ])
      .then(([tl, rec, urgent]) => {
        if (!active) return;
        setTimeline(tl);
        setReceipts(rec);
        setCrisisPlan(urgent.crisis_plan);
      })
      .catch(() => {
        // fallback already handled in api.ts
      });
    return () => {
      active = false;
    };
  }, [session, selectedDay, activeTab]);

  const handleSelectRoleLogin = async (roleId: DemoRoleId) => {
    setBusy(true);
    try {
      if (roleId === 'super_admin') {
        setSession(null);
        setViewMode('super_admin');
        return;
      }

      const personaMap: Record<Exclude<DemoRoleId, 'super_admin'>, string> = {
        student: 'student_maya',
        counsellor: 'staff_counseling',
        welfare_admin: 'staff_advising',
      };
      const nextSession = await switchDemoPersona(personaMap[roleId]);
      setSession(nextSession);
      setReceiptAnnouncement(null);
      setCareCardTimeline(null);

      if (roleId === 'student') {
        setActiveTab('dashboard');
        setViewMode(prototypeData.onboardingCompleted ? 'student' : 'onboarding');
      } else {
        setViewMode('staff');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    clearStoredToken();
    setSession(null);
    setViewMode('login');
  };

  const handleSwitchPersona = async (personaKey: string) => {
    setBusy(true);
    try {
      const next = await switchDemoPersona(personaKey);
      setSession(next);
      setActiveTab('dashboard');
      setCareCardTimeline(null);
      setReceiptAnnouncement(null);
      setViewMode(next.role === 'staff' ? 'staff' : 'student');
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setBusy(true);
    try {
      await resetDemoState();
      const freshLocal = resetPrototypeData();
      setPrototypeData(freshLocal);
      setSelectedDay(5);
      setCareCardTimeline(null);
      setReceiptAnnouncement(null);
      if (session) {
        const refreshed = await switchDemoPersona(session.persona_key);
        setSession(refreshed);
        setActiveTab('dashboard');
        setViewMode(refreshed.role === 'staff' ? 'staff' : 'student');
      } else {
        setViewMode('login');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleOpenCareCardTab = async (tl?: TimelineResponse) => {
    if (tl) {
      setCareCardTimeline(tl);
    } else if (timeline) {
      setCareCardTimeline(timeline);
    } else if (session?.role === 'student') {
      try {
        const fetched = await fetchStudentTimeline(selectedDay);
        setCareCardTimeline(fetched);
      } catch {
        // wizard handles null timeline cleanly
      }
    }
    setActiveTab('care-card');
  };

  // Support Circle handlers
  const handleAddSupportContact = (contact: Omit<SupportContact, 'id' | 'createdAt'>) => {
    updatePrototypeData((prev) => ({
      ...prev,
      noSupportCircleSelected: false,
      supportCircle: [
        ...prev.supportCircle,
        {
          ...contact,
          id: `sc-${Date.now().toString(36)}`,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  };

  const handleRemoveSupportContact = (id: string) => {
    updatePrototypeData((prev) => ({
      ...prev,
      supportCircle: prev.supportCircle.filter((c) => c.id !== id),
    }));
  };

  const handleToggleNoSupportContact = (selected: boolean) => {
    updatePrototypeData((prev) => ({
      ...prev,
      noSupportCircleSelected: selected,
      supportCircle: selected ? [] : prev.supportCircle,
    }));
  };

  // Mood handlers
  const handleChangeTodayMood = (mood: MoodLevel) => {
    updatePrototypeData((prev) => ({
      ...prev,
      todayMood: mood,
    }));
  };

  const handleLogMoodEntry = (entry: Omit<MoodEntry, 'id'>) => {
    updatePrototypeData((prev) => ({
      ...prev,
      todayMood: entry.mood,
      moodHistory: [
        ...prev.moodHistory,
        {
          ...entry,
          id: `mood-${Date.now().toString(36)}`,
        },
      ],
    }));
  };

  // Progress & Calm Toolkit handlers
  const handleAddGoal = (title: string, category: ProgressGoal['category']) => {
    updatePrototypeData((prev) => ({
      ...prev,
      goals: [
        ...prev.goals,
        { id: `goal-${Date.now().toString(36)}`, title, category, completed: false },
      ],
    }));
  };

  const handleToggleGoal = (id: string) => {
    updatePrototypeData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g)),
    }));
  };

  const handleDeleteGoal = (id: string) => {
    updatePrototypeData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  };

  const handleCompleteCalmExercise = (minutes: number) => {
    updatePrototypeData((prev) => ({
      ...prev,
      calmMinutesCompleted: prev.calmMinutesCompleted + minutes,
      toolkitSessionsCount: prev.toolkitSessionsCount + 1,
    }));
  };

  // Appointments handlers
  const handleBookMockAppointment = (appt: Omit<PrototypeAppointment, 'id'>) => {
    updatePrototypeData((prev) => ({
      ...prev,
      appointments: [
        ...prev.appointments,
        { ...appt, id: `appt-${Date.now().toString(36)}` },
      ],
    }));
  };

  const handleCancelMockAppointment = (id: string) => {
    updatePrototypeData((prev) => ({
      ...prev,
      appointments: prev.appointments.filter((a) => a.id !== id),
    }));
  };

  // Resource Hub bookmark toggle
  const handleToggleSaveResource = (id: string) => {
    updatePrototypeData((prev) => ({
      ...prev,
      savedResourceIds: prev.savedResourceIds.includes(id)
        ? prev.savedResourceIds.filter((r) => r !== id)
        : [...prev.savedResourceIds, id],
    }));
  };

  // Super Admin routing rules handlers
  const handleToggleRoutingRule = (lane: LaneSlug) => {
    updatePrototypeData((prev) => ({
      ...prev,
      routingRules: prev.routingRules.map((r) =>
        r.lane === lane ? { ...r, active: !r.active } : r
      ),
    }));
  };

  const handleUpdateRoutingSla = (lane: LaneSlug, slaTarget: string) => {
    updatePrototypeData((prev) => ({
      ...prev,
      routingRules: prev.routingRules.map((r) =>
        r.lane === lane ? { ...r, slaTarget } : r
      ),
    }));
  };

  // Render active view
  if (viewMode === 'login') {
    return (
      <LoginPage
        onSelectRole={handleSelectRoleLogin}
        onResetPrototype={handleResetDemo}
        busy={busy}
        onboardingCompleted={prototypeData.onboardingCompleted}
      />
    );
  }

  if (viewMode === 'super_admin') {
    return (
      <SuperAdminDashboardPage
        routingRules={prototypeData.routingRules}
        onToggleRule={handleToggleRoutingRule}
        onUpdateSla={handleUpdateRoutingSla}
        onResetPrototype={handleResetDemo}
        onLogout={handleLogout}
      />
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8FC] text-sm text-[#5A6278]">
        Starting PulseBridge workspace…
      </div>
    );
  }

  if (viewMode === 'onboarding' && session.role === 'student') {
    return (
      <StudentOnboardingPage
        studentName={session.display_name}
        contacts={prototypeData.supportCircle}
        noContactSelected={prototypeData.noSupportCircleSelected}
        onAddContact={handleAddSupportContact}
        onRemoveContact={handleRemoveSupportContact}
        onToggleNoContact={handleToggleNoSupportContact}
        onComplete={() => {
          updatePrototypeData((prev) => ({ ...prev, onboardingCompleted: true }));
          setActiveTab('dashboard');
          setViewMode('student');
        }}
        onSkipToDashboard={() => {
          updatePrototypeData((prev) => ({ ...prev, onboardingCompleted: true }));
          setActiveTab('dashboard');
          setViewMode('student');
        }}
      />
    );
  }

  return (
    <>
      {viewMode === 'staff' || session.role === 'staff' ? (
        <StaffQueuePage session={session} onLogout={handleLogout} />
      ) : (
        <StudentLayout
          studentName={session.display_name}
          activeTab={activeTab}
          supportTier={timeline?.current_day.tier ?? 1}
          onSelectTab={(tab) => {
            if (tab === 'care-card') {
              void handleOpenCareCardTab();
            } else {
              setActiveTab(tab);
            }
          }}
          onLogout={handleLogout}
        >
          {activeTab === 'dashboard' && (
            <StudentDashboardPage
              session={session}
              selectedDay={selectedDay}
              timeline={timeline}
              receipts={receipts}
              prototypeData={prototypeData}
              onChangeTodayMood={handleChangeTodayMood}
              onQuickPromptToCompanion={(prompt) => {
                setPendingCompanionPrompt(prompt);
                setActiveTab('companion');
              }}
              onNavigateTab={(tab) => {
                if (tab === 'care-card') {
                  void handleOpenCareCardTab();
                } else {
                  setActiveTab(tab);
                }
              }}
              onOpenCareCard={(tl) => void handleOpenCareCardTab(tl)}
            />
          )}

          {activeTab === 'companion' && (
            <AICompanionPage
              session={session}
              selectedDay={selectedDay}
              enableLocalLlmSetting={prototypeData.settings.enableLocalLlm}
              pendingPrompt={pendingCompanionPrompt}
              onConsumePendingPrompt={() => setPendingCompanionPrompt(null)}
              onOpenCareCard={() => void handleOpenCareCardTab()}
              onOpenUrgentHelp={() => setActiveTab('urgent-help')}
            />
          )}

          {activeTab === 'mood' && (
            <MoodTrackerPage
              todayMood={prototypeData.todayMood}
              moodHistory={prototypeData.moodHistory}
              timeline={timeline}
              onLogMood={handleLogMoodEntry}
            />
          )}

          {activeTab === 'progress' && (
            <MyProgressPage
              prototypeData={prototypeData}
              onAddGoal={handleAddGoal}
              onToggleGoal={handleToggleGoal}
              onDeleteGoal={handleDeleteGoal}
              onOpenToolkit={() => setActiveTab('toolkit')}
            />
          )}

          {activeTab === 'support-circle' && (
            <SupportCirclePage
              contacts={prototypeData.supportCircle}
              noContactSelected={prototypeData.noSupportCircleSelected}
              crisisPlan={crisisPlan}
              onAddContact={handleAddSupportContact}
              onRemoveContact={handleRemoveSupportContact}
              onToggleNoContact={handleToggleNoSupportContact}
              onCrisisPlanChange={setCrisisPlan}
            />
          )}

          {activeTab === 'appointments' && (
            <AppointmentsPage
              receipts={receipts}
              appointments={prototypeData.appointments}
              onBookMockAppointment={handleBookMockAppointment}
              onCancelMockAppointment={handleCancelMockAppointment}
              onOpenCareCard={() => void handleOpenCareCardTab()}
              onOpenTrustReceipt={() => setActiveTab('trust-receipt')}
            />
          )}

          {activeTab === 'toolkit' && (
            <CalmToolkitPage
              calmMinutesCompleted={prototypeData.calmMinutesCompleted}
              toolkitSessionsCount={prototypeData.toolkitSessionsCount}
              onCompleteExercise={handleCompleteCalmExercise}
            />
          )}

          {activeTab === 'resources' && (
            <ResourceHubPage
              savedResourceIds={prototypeData.savedResourceIds}
              onToggleSave={handleToggleSaveResource}
              onOpenCareCard={() => void handleOpenCareCardTab()}
              onOpenUrgentHelp={() => setActiveTab('urgent-help')}
              onOpenToolkit={() => setActiveTab('toolkit')}
            />
          )}

          {activeTab === 'care-card' && (
            <CareCardWizardPage
              timeline={careCardTimeline}
              onCancel={() => setActiveTab('dashboard')}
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
              onStartCareCard={() => void handleOpenCareCardTab()}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              session={session}
              settings={prototypeData.settings}
              onUpdateSettings={(nextSettings) =>
                updatePrototypeData((prev) => ({ ...prev, settings: nextSettings }))
              }
              onRevisitOnboarding={() => setViewMode('onboarding')}
              onResetPrototype={handleResetDemo}
            />
          )}

          {activeTab === 'urgent-help' && (
            <UrgentHelpPage
              session={session}
              onBackToToday={() => setActiveTab('dashboard')}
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
