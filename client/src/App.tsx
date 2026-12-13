import { useCallback, useEffect, useMemo, useState } from 'react';
import { PresenterDrawer } from './components/PresenterDrawer';
import { StudentLayout, type StudentTab } from './components/StudentLayout';
import {
  buildNotification,
  loadNotifications,
  loadRoleDashboardsState,
  NOTIFICATIONS_KEY,
  resetRoleDashboardsAndNotifications,
  ROLE_STORE_KEY,
  type RoleDashboardsState,
  saveNotifications,
  saveRoleDashboardsState,
} from './lib/adminMockStore';
import {
  approveAndShareCareCard,
  clearStoredToken,
  fetchDemoPersonas,
  fetchMyTrustReceipts,
  fetchStudentTimeline,
  fetchUrgentHelpOverview,
  resetDemoState,
  switchDemoPersona,
} from './lib/api';
import { buildScenarioTimeline, getDemoScenario } from './lib/demoScenarios';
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
import { CounsellorDashboardPage } from './pages/CounsellorDashboardPage';
import { LandingPage } from './pages/LandingPage';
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
import { WelfareAdminDashboardPage } from './pages/WelfareAdminDashboardPage';
import type {
  AdminManagedResource,
  AdminManagedUser,
  CounsellorCaseStage,
  CrisisPlan,
  DemoPersona,
  DemoRoleId,
  DemoScenarioId,
  LaneSlug,
  MoodEntry,
  MoodLevel,
  ProgressGoal,
  PrototypeAppointment,
  SessionInfo,
  SimulatedNotification,
  StudentPrototypeData,
  SupportContact,
  TimelineResponse,
  TrustReceipt,
  WelfareAlert,
  WelfareAlertStatus,
  WelfareRecordStatus,
} from './types';

const DEMO_MODE = (import.meta.env?.VITE_DEMO_MODE as string | undefined) !== 'false';
const SCENARIO_STORAGE_KEY = 'pulsebridge_demo_scenario_v1';
const WELFARE_ALERT_STORAGE_KEY = 'pulsebridge_welfare_alert_v1';

const VALID_SCENARIO_IDS = new Set<DemoScenarioId>([
  'normal_student',
  'temp_low_mood',
  'tier2_recommended',
  'tier2_declined',
  'tier3_concern',
  'exam_stress',
  'urgent_help',
]);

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

function resolveInitialScenario(): DemoScenarioId {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('scenario') as DemoScenarioId | null;
  if (q && VALID_SCENARIO_IDS.has(q)) return q;
  try {
    const saved = window.localStorage.getItem(SCENARIO_STORAGE_KEY) as DemoScenarioId | null;
    if (saved && VALID_SCENARIO_IDS.has(saved)) return saved;
  } catch {
    // ignore
  }
  return 'tier2_recommended';
}

function loadWelfareAlert(scenarioId: DemoScenarioId): WelfareAlert | null {
  if (scenarioId !== 'tier3_concern') return null;
  try {
    const raw = window.localStorage.getItem(WELFARE_ALERT_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as WelfareAlert;
    }
  } catch {
    // ignore
  }
  return {
    id: 'wa-maya-tier3',
    studentName: 'Maya Lin',
    referenceCode: 'PB-WELFARE-003',
    minimalMessage:
      'Sustained multi-day high-concern pattern detected (persistent sleep loss & withdrawal indicators). Confidential human review requested — private chat remains hidden.',
    status: 'Pending Review',
    detectedAt: new Date().toISOString(),
    scenarioId: 'tier3_concern',
  };
}

type AppViewMode =
  | 'landing'
  | 'login'
  | 'onboarding'
  | 'student'
  | 'counsellor'
  | 'welfare_admin'
  | 'staff'
  | 'super_admin';

function resolveInitialViewMode(): AppViewMode {
  const params = new URLSearchParams(window.location.search);
  if (params.get('view') === 'login') return 'login';
  return 'landing';
}

export function App() {
  const [viewMode, setViewMode] = useState<AppViewMode>(resolveInitialViewMode);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [personas, setPersonas] = useState<DemoPersona[]>(MOCK_PERSONAS);
  const [selectedDay, setSelectedDay] = useState<number>(resolveInitialDayFromQuery);
  const [activeTab, setActiveTab] = useState<StudentTab>('dashboard');
  const [activeScenarioId, setActiveScenarioId] = useState<DemoScenarioId>(resolveInitialScenario);
  const [welfareAlert, setWelfareAlert] = useState<WelfareAlert | null>(() =>
    loadWelfareAlert(resolveInitialScenario())
  );

  const [prototypeData, setPrototypeData] = useState<StudentPrototypeData>(() =>
    loadPrototypeData()
  );
  const [roleState, setRoleState] = useState<RoleDashboardsState>(() =>
    loadRoleDashboardsState()
  );
  const [notifications, setNotifications] = useState<SimulatedNotification[]>(() =>
    loadNotifications()
  );

  const [receipts, setReceipts] = useState<TrustReceipt[]>([]);
  const [crisisPlan, setCrisisPlan] = useState<CrisisPlan | null>(null);
  const [careCardTimeline, setCareCardTimeline] = useState<TimelineResponse | null>(null);
  const [receiptAnnouncement, setReceiptAnnouncement] = useState<string | null>(null);
  const [pendingCompanionPrompt, setPendingCompanionPrompt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeScenario = useMemo(
    () => getDemoScenario(activeScenarioId),
    [activeScenarioId]
  );

  const timeline = useMemo(() => {
    return buildScenarioTimeline(
      activeScenario,
      session?.user_id ?? 'student-maya',
      session?.display_name ?? 'Maya Lin'
    );
  }, [activeScenario, session]);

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

  const updateRoleState = useCallback(
    (updater: (prev: RoleDashboardsState) => RoleDashboardsState) => {
      setRoleState((prev) => {
        const next = updater(prev);
        saveRoleDashboardsState(next);
        return next;
      });
    },
    []
  );

  const pushNotification = useCallback(
    (
      type: SimulatedNotification['type'],
      title: string,
      message: string,
      audiences: SimulatedNotification['audiences']
    ) => {
      const item = buildNotification(type, title, message, audiences);
      setNotifications((prev) => {
        const next = [item, ...prev];
        saveNotifications(next);
        return next;
      });
    },
    []
  );

  const handleMarkNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      saveNotifications(next);
      return next;
    });
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      saveNotifications(next);
      return next;
    });
  }, []);

  const handleClearNotifications = useCallback(() => {
    setNotifications([]);
    saveNotifications([]);
  }, []);

  const handleSimulateNotification = useCallback(
    (type: SimulatedNotification['type']) => {
      switch (type) {
        case 'referral_received':
          pushNotification(
            'referral_received',
            'Counselling referral received',
            'Maya Lin shared Care Card PB-2026-0105 with Campus Counseling.',
            ['counsellor', 'super_admin']
          );
          break;
        case 'appointment_scheduled':
          pushNotification(
            'appointment_scheduled',
            'Appointment scheduled',
            'Dr. Priya Nair confirmed Tomorrow, 11:15 AM - 11:45 AM for Maya Lin.',
            ['student', 'counsellor']
          );
          break;
        case 'tier3_alert_created':
          pushNotification(
            'tier3_alert_created',
            'Tier 3 alert created',
            'Confidential high-concern alert PB-WELFARE-003 queued for Welfare Admin review.',
            ['welfare_admin', 'super_admin']
          );
          break;
        case 'welfare_acknowledged':
          pushNotification(
            'welfare_acknowledged',
            'Welfare alert acknowledged',
            'Welfare Admin acknowledged alert PB-WELFARE-003 and assigned Dr. Priya Nair.',
            ['welfare_admin', 'super_admin', 'counsellor']
          );
          break;
      }
    },
    [pushNotification]
  );

  // Cross-tab sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SCENARIO_STORAGE_KEY && e.newValue && VALID_SCENARIO_IDS.has(e.newValue as DemoScenarioId)) {
        const nextId = e.newValue as DemoScenarioId;
        setActiveScenarioId(nextId);
        setWelfareAlert(loadWelfareAlert(nextId));
      }
      if (e.key === WELFARE_ALERT_STORAGE_KEY) {
        setWelfareAlert(e.newValue ? (JSON.parse(e.newValue) as WelfareAlert) : null);
      }
      if (e.key === ROLE_STORE_KEY && e.newValue) {
        setRoleState(JSON.parse(e.newValue) as RoleDashboardsState);
      }
      if (e.key === NOTIFICATIONS_KEY && e.newValue) {
        setNotifications(JSON.parse(e.newValue) as SimulatedNotification[]);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Boot personas & honor explicit ?persona= URL deep-links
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
        if (switched.persona_key === 'staff_counseling') {
          setViewMode('counsellor');
        } else if (switched.persona_key === 'staff_advising') {
          setViewMode('welfare_admin');
        } else if (switched.role === 'staff') {
          setViewMode('staff');
        } else {
          setViewMode('student');
        }
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  // Load Trust Receipts & crisis plan for student
  useEffect(() => {
    if (!session || session.role !== 'student') return;
    let active = true;
    Promise.all([fetchMyTrustReceipts(), fetchUrgentHelpOverview()])
      .then(([rec, urgent]) => {
        if (!active) return;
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

  const handleSelectScenario = useCallback(
    (scenarioId: DemoScenarioId) => {
      const cfg = getDemoScenario(scenarioId);
      setActiveScenarioId(scenarioId);
      setSelectedDay(cfg.dayNumber);
      try {
        window.localStorage.setItem(SCENARIO_STORAGE_KEY, scenarioId);
      } catch {
        // ignore
      }

      if (cfg.requiresWelfareAlert) {
        const alert: WelfareAlert = {
          id: 'wa-maya-tier3',
          studentName: 'Maya Lin',
          referenceCode: 'PB-WELFARE-003',
          minimalMessage:
            'Sustained multi-day high-concern pattern detected (persistent sleep loss & withdrawal indicators). Confidential human review requested — private chat remains hidden.',
          status: 'Pending Review',
          detectedAt: new Date().toISOString(),
          scenarioId: 'tier3_concern',
        };
        setWelfareAlert(alert);
        try {
          window.localStorage.setItem(WELFARE_ALERT_STORAGE_KEY, JSON.stringify(alert));
        } catch {
          // ignore
        }
        updateRoleState((prev) => {
          const withoutMaya = prev.welfareAlerts.filter((a) => a.id !== 'wa-maya-tier3');
          return {
            ...prev,
            welfareAlerts: [
              {
                id: 'wa-maya-tier3',
                referenceCode: 'PB-WELFARE-003',
                studentName: 'Maya Lin',
                program: '2nd Year · Computer Science',
                minimalMessage: alert.minimalMessage,
                durationSummary: '4+ consecutive days of severe strain indicators',
                status: 'Pending Review',
                assignedPersonnel: 'Unassigned',
                detectedAt: 'Just now',
              },
              ...withoutMaya,
            ],
          };
        });
        pushNotification(
          'tier3_alert_created',
          'Tier 3 alert created',
          'Confidential Welfare Alert PB-WELFARE-003 queued as Pending Review.',
          ['welfare_admin', 'super_admin']
        );
      } else {
        setWelfareAlert(null);
        try {
          window.localStorage.removeItem(WELFARE_ALERT_STORAGE_KEY);
        } catch {
          // ignore
        }
        updateRoleState((prev) => ({
          ...prev,
          welfareAlerts: prev.welfareAlerts.filter((a) => a.id !== 'wa-maya-tier3'),
        }));
      }

      updatePrototypeData((prev) => ({
        ...prev,
        todayMood: cfg.defaultMood,
      }));

      if (cfg.opensUrgentHelp) {
        setActiveTab('urgent-help');
      } else if (activeTab === 'urgent-help') {
        setActiveTab('dashboard');
      }
    },
    [activeTab, pushNotification, updatePrototypeData, updateRoleState]
  );

  const handleApproveTier2CareCard = async (card: {
    situationSummary: string;
    keyStressors: string;
    routinePattern: string;
    requestedSupport: string;
  }) => {
    const expiresAt = new Date(
      Date.now() + prototypeData.settings.defaultExpiryDays * 86400 * 1000
    ).toISOString();

    await approveAndShareCareCard({
      context: `${card.situationSummary.trim()} (${card.routinePattern.trim()})`,
      key_stressors: card.keyStressors.trim(),
      requested_support: card.requestedSupport.trim(),
      selected_concerns: ['emotional', 'coursework'],
      expires_at: expiresAt,
      grants: [
        {
          lane: 'counseling',
          allow_context: true,
          allow_key_stressors: true,
          allow_requested_support: true,
          allow_trend: true,
        },
      ],
    });
    const updatedReceipts = await fetchMyTrustReceipts();
    setReceipts(updatedReceipts);

    const newRefCode = `PB-2026-${String(105 + roleState.counsellorCases.length).padStart(4, '0')}`;
    updateRoleState((prev) => ({
      ...prev,
      counsellorCases: [
        {
          id: `c-ref-${Date.now().toString(36)}`,
          referenceCode: newRefCode,
          studentName: session?.display_name ?? 'Maya Lin',
          yearMajor: '2nd Year · Computer Science',
          receivedAt: 'Just now',
          stage: 'New Referral',
          urgencyLabel: 'Tier 2 Recommended',
          careCard: {
            situationSummary: card.situationSummary.trim(),
            keyStressors: card.keyStressors.trim(),
            routinePattern: card.routinePattern.trim(),
            requestedSupport: card.requestedSupport.trim(),
          },
          privateNotes: [],
        },
        ...prev.counsellorCases,
      ],
    }));

    pushNotification(
      'referral_received',
      'Counselling referral received',
      `${session?.display_name ?? 'Maya Lin'} approved Care Card ${newRefCode} for Campus Counseling.`,
      ['counsellor', 'super_admin']
    );
  };

  // Counsellor Dashboard handlers
  const handleAcceptCounsellorReferral = (caseId: string) => {
    updateRoleState((prev) => ({
      ...prev,
      counsellorCases: prev.counsellorCases.map((c) =>
        c.id === caseId ? { ...c, stage: 'Active' } : c
      ),
    }));
  };

  const handleUpdateCounsellorStage = (caseId: string, stage: CounsellorCaseStage) => {
    updateRoleState((prev) => ({
      ...prev,
      counsellorCases: prev.counsellorCases.map((c) =>
        c.id === caseId ? { ...c, stage } : c
      ),
    }));
  };

  const handleScheduleCounsellorAppointment = (caseId: string, slotLabel: string) => {
    const target = roleState.counsellorCases.find((c) => c.id === caseId);
    updateRoleState((prev) => ({
      ...prev,
      counsellorCases: prev.counsellorCases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              appointmentSlot: slotLabel,
              stage: c.stage === 'New Referral' || c.stage === 'Pending' ? 'Active' : c.stage,
            }
          : c
      ),
    }));
    if (target) {
      updatePrototypeData((prev) => ({
        ...prev,
        appointments: [
          {
            id: `appt-c-${Date.now().toString(36)}`,
            lane: 'counseling',
            laneLabel: 'Counseling',
            staffName: session?.display_name ?? 'Dr. Priya Nair',
            slotLabel,
            status: 'Confirmed',
            notes: `Scheduled from ${target.referenceCode}`,
          },
          ...prev.appointments,
        ],
      }));
      pushNotification(
        'appointment_scheduled',
        'Appointment scheduled',
        `${session?.display_name ?? 'Dr. Priya Nair'} scheduled ${slotLabel} for ${target.studentName}.`,
        ['student', 'counsellor']
      );
    }
  };

  const handleAddCounsellorNote = (caseId: string, note: string) => {
    updateRoleState((prev) => ({
      ...prev,
      counsellorCases: prev.counsellorCases.map((c) =>
        c.id === caseId ? { ...c, privateNotes: [...c.privateNotes, note] } : c
      ),
    }));
  };

  // Welfare Admin handlers
  const handleAcknowledgeWelfareAlert = (id: string) => {
    const target = roleState.welfareAlerts.find((a) => a.id === id);
    updateRoleState((prev) => ({
      ...prev,
      welfareAlerts: prev.welfareAlerts.map((a) =>
        a.id === id ? { ...a, status: 'Acknowledged' } : a
      ),
    }));
    if (id === 'wa-maya-tier3' && welfareAlert) {
      const updated = { ...welfareAlert, status: 'Reviewing' as WelfareAlertStatus };
      setWelfareAlert(updated);
      try {
        window.localStorage.setItem(WELFARE_ALERT_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
    if (target) {
      pushNotification(
        'welfare_acknowledged',
        'Welfare alert acknowledged',
        `${session?.display_name ?? 'Jordan Alvarez'} acknowledged ${target.referenceCode} (${target.studentName}).`,
        ['welfare_admin', 'super_admin', 'counsellor']
      );
    }
  };

  const handleAssignWelfarePersonnel = (id: string, person: string) => {
    updateRoleState((prev) => ({
      ...prev,
      welfareAlerts: prev.welfareAlerts.map((a) =>
        a.id === id ? { ...a, assignedPersonnel: person } : a
      ),
    }));
  };

  const handleUpdateWelfareRecordStatus = (id: string, status: WelfareRecordStatus) => {
    updateRoleState((prev) => ({
      ...prev,
      welfareAlerts: prev.welfareAlerts.map((a) => (a.id === id ? { ...a, status } : a)),
    }));
  };

  // Super Admin user & resource handlers
  const handleToggleUserStatus = (id: string) => {
    updateRoleState((prev) => ({
      ...prev,
      adminUsers: prev.adminUsers.map((u) =>
        u.id === id ? { ...u, status: u.status === 'Active' ? 'Paused' : 'Active' } : u
      ),
    }));
  };

  const handleAddUser = (user: Omit<AdminManagedUser, 'id'>) => {
    updateRoleState((prev) => ({
      ...prev,
      adminUsers: [...prev.adminUsers, { ...user, id: `u-${Date.now().toString(36)}` }],
    }));
  };

  const handleToggleResourceStatus = (id: string) => {
    updateRoleState((prev) => ({
      ...prev,
      adminResources: prev.adminResources.map((r) =>
        r.id === id
          ? { ...r, status: r.status === 'Published' ? 'Draft' : 'Published' }
          : r
      ),
    }));
  };

  const handleAddResource = (res: Omit<AdminManagedResource, 'id'>) => {
    updateRoleState((prev) => ({
      ...prev,
      adminResources: [...prev.adminResources, { ...res, id: `ar-${Date.now().toString(36)}` }],
    }));
  };

  const handleNavigateFromLanding = async (tab: StudentTab, initialMessage?: string) => {
    setBusy(true);
    try {
      const nextSession = await switchDemoPersona('student_maya');
      setSession(nextSession);
      setReceiptAnnouncement(null);
      setCareCardTimeline(null);
      if (initialMessage) {
        setPendingCompanionPrompt(initialMessage);
      }
      if (tab === 'care-card') {
        try {
          const tl = await fetchStudentTimeline(selectedDay);
          setCareCardTimeline(tl);
        } catch {
          // wizard handles null timeline cleanly
        }
      }
      setActiveTab(tab);
      setViewMode('student');
    } finally {
      setBusy(false);
    }
  };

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
        setActiveTab(activeScenario.opensUrgentHelp ? 'urgent-help' : 'dashboard');
        setViewMode(prototypeData.onboardingCompleted ? 'student' : 'onboarding');
      } else if (roleId === 'counsellor') {
        setViewMode('counsellor');
      } else {
        setViewMode('welfare_admin');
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
      if (next.persona_key === 'staff_counseling') {
        setViewMode('counsellor');
      } else if (next.persona_key === 'staff_advising') {
        setViewMode('welfare_admin');
      } else if (next.role === 'staff') {
        setViewMode('staff');
      } else {
        setViewMode('student');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setBusy(true);
    try {
      await resetDemoState();
      const freshLocal = resetPrototypeData();
      const freshRoles = resetRoleDashboardsAndNotifications();
      setPrototypeData(freshLocal);
      setRoleState(freshRoles.roleState);
      setNotifications(freshRoles.notifications);
      handleSelectScenario('tier2_recommended');
      setCareCardTimeline(null);
      setReceiptAnnouncement(null);
      if (session) {
        const refreshed = await switchDemoPersona(session.persona_key);
        setSession(refreshed);
        setActiveTab('dashboard');
        if (refreshed.persona_key === 'staff_counseling') {
          setViewMode('counsellor');
        } else if (refreshed.persona_key === 'staff_advising') {
          setViewMode('welfare_admin');
        } else if (refreshed.role === 'staff') {
          setViewMode('staff');
        } else {
          setViewMode('student');
        }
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

  const handleBookMockAppointment = (appt: Omit<PrototypeAppointment, 'id'>) => {
    updatePrototypeData((prev) => ({
      ...prev,
      appointments: [
        ...prev.appointments,
        { ...appt, id: `appt-${Date.now().toString(36)}` },
      ],
    }));
    pushNotification(
      'appointment_scheduled',
      'Appointment scheduled',
      `${appt.laneLabel}: ${appt.slotLabel}`,
      ['student', 'counsellor']
    );
  };

  const handleCancelMockAppointment = (id: string) => {
    updatePrototypeData((prev) => ({
      ...prev,
      appointments: prev.appointments.filter((a) => a.id !== id),
    }));
  };

  const handleToggleSaveResource = (id: string) => {
    updatePrototypeData((prev) => ({
      ...prev,
      savedResourceIds: prev.savedResourceIds.includes(id)
        ? prev.savedResourceIds.filter((r) => r !== id)
        : [...prev.savedResourceIds, id],
    }));
  };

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
  if (viewMode === 'landing') {
    return (
      <LandingPage
        onStartPrivateChat={(msg) => void handleNavigateFromLanding('companion', msg)}
        onOpenRolePortal={() => setViewMode('login')}
        onSelectRole={(role) => void handleSelectRoleLogin(role)}
        onOpenStudentPage={(tab) => void handleNavigateFromLanding(tab)}
      />
    );
  }

  if (viewMode === 'login') {
    return (
      <LoginPage
        onSelectRole={handleSelectRoleLogin}
        onResetPrototype={handleResetDemo}
        onBackToHome={() => setViewMode('landing')}
        busy={busy}
        onboardingCompleted={prototypeData.onboardingCompleted}
      />
    );
  }

  if (viewMode === 'super_admin') {
    return (
      <>
        <SuperAdminDashboardPage
          routingRules={prototypeData.routingRules}
          counsellorCases={roleState.counsellorCases}
          welfareAlerts={roleState.welfareAlerts}
          adminUsers={roleState.adminUsers}
          adminResources={roleState.adminResources}
          notifications={notifications}
          onToggleRule={handleToggleRoutingRule}
          onUpdateSla={handleUpdateRoutingSla}
          onToggleUserStatus={handleToggleUserStatus}
          onAddUser={handleAddUser}
          onToggleResourceStatus={handleToggleResourceStatus}
          onAddResource={handleAddResource}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onClearNotifications={handleClearNotifications}
          onSimulateNotification={handleSimulateNotification}
          onResetPrototype={handleResetDemo}
          onLogout={handleLogout}
        />
        <PresenterDrawer
          session={session}
          personas={personas}
          selectedDay={selectedDay}
          activeScenarioId={activeScenarioId}
          demoMode={DEMO_MODE}
          onSelectScenario={handleSelectScenario}
          onQuickSwitchRole={handleSelectRoleLogin}
          onChangeDay={setSelectedDay}
          onSwitchPersona={handleSwitchPersona}
          onTriggerUrgentScenario={() => setActiveTab('urgent-help')}
          onResetDemo={handleResetDemo}
          busy={busy}
        />
      </>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] text-sm text-[#5C6073]">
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
          setActiveTab(activeScenario.opensUrgentHelp ? 'urgent-help' : 'dashboard');
          setViewMode('student');
        }}
        onBackToHome={() => setViewMode('landing')}
      />
    );
  }

  return (
    <>
      {viewMode === 'counsellor' ? (
        <CounsellorDashboardPage
          session={session}
          cases={roleState.counsellorCases}
          notifications={notifications}
          onAcceptReferral={handleAcceptCounsellorReferral}
          onUpdateStage={handleUpdateCounsellorStage}
          onScheduleAppointment={handleScheduleCounsellorAppointment}
          onAddPrivateNote={handleAddCounsellorNote}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onClearNotifications={handleClearNotifications}
          onSimulateNotification={handleSimulateNotification}
          onLogout={handleLogout}
        />
      ) : viewMode === 'welfare_admin' ? (
        <WelfareAdminDashboardPage
          session={session}
          alerts={roleState.welfareAlerts}
          notifications={notifications}
          onAcknowledgeAlert={handleAcknowledgeWelfareAlert}
          onAssignPersonnel={handleAssignWelfarePersonnel}
          onUpdateAlertStatus={handleUpdateWelfareRecordStatus}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onClearNotifications={handleClearNotifications}
          onSimulateNotification={handleSimulateNotification}
          onLogout={handleLogout}
        />
      ) : viewMode === 'staff' || session.role === 'staff' ? (
        <StaffQueuePage
          session={session}
          welfareAlert={welfareAlert}
          onUpdateWelfareAlertStatus={(status) => {
            setWelfareAlert((prev) => (prev ? { ...prev, status } : null));
          }}
          onLogout={handleLogout}
        />
      ) : (
        <StudentLayout
          studentName={session.display_name}
          activeTab={activeTab}
          supportTier={activeScenario.tier}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onClearNotifications={handleClearNotifications}
          onSimulateNotification={handleSimulateNotification}
          onSelectTab={(tab) => {
            if (tab === 'care-card') {
              void handleOpenCareCardTab();
            } else {
              setActiveTab(tab);
            }
          }}
          onBackToHome={() => setViewMode('landing')}
          onLogout={handleLogout}
        >
          {activeTab === 'dashboard' && (
            <StudentDashboardPage
              session={session}
              selectedDay={selectedDay}
              timeline={timeline}
              receipts={receipts}
              prototypeData={prototypeData}
              activeScenario={activeScenario}
              welfareAlert={welfareAlert}
              demoMode={DEMO_MODE}
              onSelectScenario={handleSelectScenario}
              onDeclineTier2={() => handleSelectScenario('tier2_declined')}
              onApproveTier2CareCard={handleApproveTier2CareCard}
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
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'resources' && (
            <ResourceHubPage
              savedResourceIds={prototypeData.savedResourceIds}
              adminResources={roleState.adminResources}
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
              onRecordShared={(msg) => {
                setReceiptAnnouncement(msg);
                pushNotification(
                  'referral_received',
                  'Counselling referral received',
                  msg,
                  ['counsellor', 'super_admin']
                );
              }}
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
              supportTier={activeScenario.tier}
              supportCircle={prototypeData.supportCircle}
              onOpenCounsellorCareCard={() => void handleOpenCareCardTab()}
              onOpenSupportCircle={() => setActiveTab('support-circle')}
              onBackToToday={() => setActiveTab('dashboard')}
            />
          )}
        </StudentLayout>
      )}

      <PresenterDrawer
        session={session}
        personas={personas}
        selectedDay={selectedDay}
        activeScenarioId={activeScenarioId}
        demoMode={DEMO_MODE}
        onSelectScenario={handleSelectScenario}
        onQuickSwitchRole={handleSelectRoleLogin}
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
