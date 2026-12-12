import { useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { NotificationCenter } from '../components/NotificationCenter';
import { PulseBridgeLogo } from '../components/PulseBridgeLogo';
import type {
  AdminManagedResource,
  AdminManagedUser,
  CounsellorReferralCase,
  LaneSlug,
  RoutingRule,
  SimulatedNotification,
  WelfareAlertRecord,
} from '../types';

type AdminTab = 'departments' | 'users' | 'resources';

interface SuperAdminDashboardPageProps {
  routingRules: RoutingRule[];
  counsellorCases: CounsellorReferralCase[];
  welfareAlerts: WelfareAlertRecord[];
  adminUsers: AdminManagedUser[];
  adminResources: AdminManagedResource[];
  notifications: SimulatedNotification[];
  onToggleRule: (lane: LaneSlug) => void;
  onUpdateSla: (lane: LaneSlug, slaTarget: string) => void;
  onToggleUserStatus: (id: string) => void;
  onAddUser: (user: Omit<AdminManagedUser, 'id'>) => void;
  onToggleResourceStatus: (id: string) => void;
  onAddResource: (res: Omit<AdminManagedResource, 'id'>) => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  onClearNotifications: () => void;
  onSimulateNotification: (type: SimulatedNotification['type']) => void;
  onResetPrototype: () => void;
  onLogout: () => void;
}

export function SuperAdminDashboardPage({
  routingRules,
  counsellorCases,
  welfareAlerts,
  adminUsers,
  adminResources,
  notifications,
  onToggleRule,
  onUpdateSla,
  onToggleUserStatus,
  onAddUser,
  onToggleResourceStatus,
  onAddResource,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onClearNotifications,
  onSimulateNotification,
  onResetPrototype,
  onLogout,
}: SuperAdminDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('departments');
  const [notice, setNotice] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<'All' | AdminManagedUser['role']>('All');

  // Add user inline state
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<AdminManagedUser['role']>('Counsellor');
  const [newUserDept, setNewUserDept] = useState('Campus Counseling');

  // Add resource inline state
  const [newResTitle, setNewResTitle] = useState('');
  const [newResCategory, setNewResCategory] = useState<AdminManagedResource['category']>('Campus');
  const [newResContact, setNewResContact] = useState('');

  const activeSupportCasesCount =
    counsellorCases.filter((c) => c.stage !== 'Resolved').length +
    welfareAlerts.filter((a) => a.status !== 'Resolved').length;

  const filteredUsers = adminUsers.filter((u) => roleFilter === 'All' || u.role === roleFilter);

  const showBanner = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;
    onAddUser({
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      role: newUserRole,
      department: newUserDept.trim() || 'Campus Wellbeing',
      status: 'Active',
    });
    showBanner(`Added ${newUserName.trim()} (${newUserRole}).`);
    setNewUserName('');
    setNewUserEmail('');
  };

  const handleCreateResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResTitle.trim() || !newResContact.trim()) return;
    onAddResource({
      title: newResTitle.trim(),
      category: newResCategory,
      contact: newResContact.trim(),
      availability: 'Mon–Fri · Campus Hours',
      status: 'Published',
    });
    showBanner(`Added resource "${newResTitle.trim()}".`);
    setNewResTitle('');
    setNewResContact('');
  };

  return (
    <div
      className="min-h-screen text-[#303344]"
      style={{
        backgroundImage: [
          'radial-gradient(circle at 10% 8%, rgba(235, 230, 248, 0.55) 0%, rgba(235, 230, 248, 0) 38%)',
          'radial-gradient(circle at 90% 12%, rgba(255, 249, 230, 0.75) 0%, rgba(255, 249, 230, 0) 40%)',
        ].join(', '),
        backgroundColor: '#FFFFFF',
      }}
    >
      {/* Airy Editorial Header */}
      <header className="sticky top-0 z-20 border-b border-[#EAE7F2] bg-[#FFFFFF]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3.5">
            <PulseBridgeLogo size="sm" />
            <div className="hidden sm:flex items-center gap-2.5 border-l border-[#EAE7F2] pl-3.5">
              <span className="rounded-full bg-[#EBE6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#655296]">
                Super Admin
              </span>
              <span className="text-xs text-[#7D8094]">Campus Wellbeing Operations</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <NotificationCenter
              audience="super_admin"
              notifications={notifications}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
              onClearAll={onClearNotifications}
              onSimulateEvent={onSimulateNotification}
            />
            <button
              type="button"
              onClick={() => {
                onResetPrototype();
                showBanner('Prototype data reset to initial seeded state.');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-3.5 text-xs font-medium text-[#5C6073] transition hover:bg-[#EBE6F8]/60 hover:text-[#655296]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-4 text-xs font-medium text-[#5C6073] transition hover:bg-[#EBE6F8]/60 hover:text-[#303344]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
              <span>Switch Role</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl animate-pb-in space-y-7 px-5 py-8 pb-20 sm:px-8">
        {notice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-full border border-[#D4E6D7] bg-[#EAF2EB] px-4 py-2 text-xs font-medium text-[#4E745E]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {/* Calm Editorial Title + Single Summary Pill Strip */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="font-editorial text-3xl sm:text-[36px] font-medium leading-tight text-[#303344]">
              System Oversight
            </h1>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-[#5C6073]">
              <Lock className="h-3.5 w-3.5 text-[#7663A8]" aria-hidden="true" />
              <span>0 transcripts exposed · aggregate departments, users, and resources only.</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#EAE7F2] bg-[#FFFFFF]/90 px-4 py-2.5 shadow-2xs">
            <span className="inline-flex items-center rounded-full bg-[#EBE6F8] px-3 py-1 text-xs font-semibold text-[#655296]">
              1,420 Students
            </span>
            <span className="inline-flex items-center rounded-full bg-[#EAF2EB] px-3 py-1 text-xs font-semibold text-[#4E745E]">
              18 Counsellors
            </span>
            <span className="inline-flex items-center rounded-full bg-[#FFF9E6] border border-[#EDE1BA] px-3 py-1 text-xs font-semibold text-[#7D6628]">
              {activeSupportCasesCount} Active Cases
            </span>
            <span className="inline-flex items-center rounded-full bg-[#FBEFF3] px-3 py-1 text-xs font-semibold text-[#A34B69]">
              1.8d Avg Response
            </span>
          </div>
        </section>

        {/* Clean Section Switcher Tabs */}
        <div
          role="tablist"
          aria-label="Admin workspace sections"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] p-1.5 shadow-2xs"
        >
          {(
            [
              { id: 'departments', label: 'Departments & System', icon: Building2 },
              { id: 'users', label: `Users (${adminUsers.length})`, icon: Users },
              { id: 'resources', label: `Resources (${adminResources.length})`, icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs font-semibold transition ${
                  selected
                    ? 'bg-[#7663A8] text-white shadow-2xs'
                    : 'text-[#5C6073] hover:bg-[#FAF9FC] hover:text-[#303344]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Department Overview + System Overview */}
        {activeTab === 'departments' && (
          <div className="grid gap-7 lg:grid-cols-12 items-start">
            <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-6 shadow-[0_14px_38px_-26px_rgba(48,51,68,0.14)] lg:col-span-8 space-y-4">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#303344]">
                  Department Routing &amp; SLAs
                </h2>
                <p className="mt-0.5 text-xs text-[#5C6073]">
                  Configure response targets and active status across support lanes.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#EAE7F2] text-[11px] font-semibold uppercase tracking-wider text-[#7D8094]">
                      <th className="py-2.5 pr-4">Department</th>
                      <th className="py-2.5 pr-4">Lead</th>
                      <th className="py-2.5 pr-4">SLA</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EEF7]">
                    {routingRules.map((rule) => (
                      <tr key={rule.lane}>
                        <td className="py-3.5 pr-4 font-semibold text-[#303344]">
                          {rule.departmentName}
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#5C6073]">{rule.leadStaff}</td>
                        <td className="py-3.5 pr-4">
                          <select
                            aria-label={`SLA target for ${rule.departmentName}`}
                            value={rule.slaTarget}
                            onChange={(e) => {
                              onUpdateSla(rule.lane, e.target.value);
                              showBanner(`Updated SLA for ${rule.departmentName} to ${e.target.value}.`);
                            }}
                            className="h-8 rounded-xl border border-[#EAE7F2] bg-[#FAF9FC] px-2.5 text-xs font-medium text-[#303344]"
                          >
                            <option value="< 12 hours">&lt; 12 hours</option>
                            <option value="< 24 hours">&lt; 24 hours</option>
                            <option value="< 48 hours">&lt; 48 hours</option>
                            <option value="< 72 hours">&lt; 72 hours</option>
                          </select>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              rule.active
                                ? 'bg-[#EAF2EB] text-[#4E745E]'
                                : 'bg-[#FAF9FC] text-[#7D8094]'
                            }`}
                          >
                            {rule.active ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onToggleRule(rule.lane);
                              showBanner(
                                `${rule.departmentName} ${rule.active ? 'paused' : 'enabled'}.`
                              );
                            }}
                            className="h-8 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#5C6073] transition hover:border-[#7663A8] hover:text-[#655296]"
                          >
                            {rule.active ? 'Pause' : 'Enable'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-6 shadow-[0_14px_38px_-26px_rgba(48,51,68,0.14)] lg:col-span-4 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#7663A8]" aria-hidden="true" />
                <h2 className="font-editorial text-xl font-medium text-[#303344]">System Health</h2>
              </div>
              <ul className="space-y-2.5 text-xs">
                <li className="flex items-center justify-between rounded-2xl bg-[#FAF9FC] px-4 py-3">
                  <span className="text-[#5C6073]">Consent allowlist guard</span>
                  <span className="font-semibold text-[#4E745E]">Active</span>
                </li>
                <li className="flex items-center justify-between rounded-2xl bg-[#FAF9FC] px-4 py-3">
                  <span className="text-[#5C6073]">Fail-closed audit log</span>
                  <span className="font-semibold text-[#4E745E]">Verified</span>
                </li>
                <li className="flex items-center justify-between rounded-2xl bg-[#FAF9FC] px-4 py-3">
                  <span className="text-[#5C6073]">Urgent help bypass</span>
                  <span className="font-semibold text-[#4E745E]">Always Ready</span>
                </li>
                <li className="flex items-center justify-between rounded-2xl bg-[#FAF9FC] px-4 py-3">
                  <span className="text-[#5C6073]">Exam-stress guard</span>
                  <span className="font-semibold text-[#7D6628]">Routine-aware</span>
                </li>
                <li className="flex items-center justify-between rounded-2xl bg-[#EBE6F8]/55 px-4 py-3">
                  <span className="text-[#5C6073]">Notification events</span>
                  <span className="font-semibold text-[#655296]">{notifications.length} logged</span>
                </li>
              </ul>
            </section>
          </div>
        )}

        {/* TAB 2: User Management */}
        {activeTab === 'users' && (
          <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-6 shadow-[0_14px_38px_-26px_rgba(48,51,68,0.14)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#303344]">
                  User Management ({filteredUsers.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#5C6073]">
                  Manage student, counsellor, and welfare admin access.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Student', 'Counsellor', 'Welfare Admin', 'Super Admin'] as const).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRoleFilter(r)}
                      aria-pressed={roleFilter === r}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        roleFilter === r
                          ? 'border-[#7663A8] bg-[#EBE6F8] text-[#655296] font-semibold'
                          : 'border-[#EAE7F2] bg-[#FAF9FC] text-[#5C6073] hover:text-[#303344]'
                      }`}
                    >
                      {r}
                    </button>
                  )
                )}
              </div>
            </div>

            <form onSubmit={handleCreateUser} className="grid gap-2.5 sm:grid-cols-5">
              <input
                type="text"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="Full name"
                className="h-9 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-4 text-xs text-[#303344] placeholder:text-[#8C8FA3]"
              />
              <input
                type="email"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                placeholder="campus@email.edu"
                className="h-9 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-4 text-xs text-[#303344] placeholder:text-[#8C8FA3]"
              />
              <select
                aria-label="New user role"
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as AdminManagedUser['role'])}
                className="h-9 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-3.5 text-xs text-[#303344]"
              >
                <option value="Student">Student</option>
                <option value="Counsellor">Counsellor</option>
                <option value="Welfare Admin">Welfare Admin</option>
                <option value="Super Admin">Super Admin</option>
              </select>
              <input
                type="text"
                value={newUserDept}
                onChange={(e) => setNewUserDept(e.target.value)}
                placeholder="Department"
                className="h-9 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-4 text-xs text-[#303344] placeholder:text-[#8C8FA3]"
              />
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#7663A8] px-4 text-xs font-semibold text-white transition hover:bg-[#655296]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add User</span>
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EAE7F2] text-[11px] font-semibold uppercase tracking-wider text-[#7D8094]">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Department</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEF7]">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4 font-semibold text-[#303344]">{u.name}</td>
                      <td className="py-3 pr-4 text-xs text-[#5C6073]">{u.email}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-[#EBE6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#655296]">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#5C6073]">{u.department}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.status === 'Active'
                              ? 'bg-[#EAF2EB] text-[#4E745E]'
                              : 'bg-[#FBEFF3] text-[#A34B69]'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            onToggleUserStatus(u.id);
                            showBanner(
                              `Updated ${u.name} to ${u.status === 'Active' ? 'Paused' : 'Active'}.`
                            );
                          }}
                          className="h-8 rounded-full border border-[#EAE7F2] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#5C6073] transition hover:border-[#7663A8] hover:text-[#655296]"
                        >
                          {u.status === 'Active' ? 'Pause' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: Resource Management */}
        {activeTab === 'resources' && (
          <section className="rounded-[24px] border border-[#EAE7F2] bg-[#FFFFFF] p-6 shadow-[0_14px_38px_-26px_rgba(48,51,68,0.14)] space-y-5">
            <div>
              <h2 className="font-editorial text-2xl font-medium text-[#303344]">
                Resource Hub Directory ({adminResources.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#5C6073]">
                Publish or pause campus wellbeing resources visible to students.
              </p>
            </div>

            <form onSubmit={handleCreateResource} className="grid gap-2.5 sm:grid-cols-4">
              <input
                type="text"
                value={newResTitle}
                onChange={(e) => setNewResTitle(e.target.value)}
                placeholder="Resource title"
                className="h-9 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-4 text-xs text-[#303344] placeholder:text-[#8C8FA3]"
              />
              <select
                aria-label="Resource category"
                value={newResCategory}
                onChange={(e) =>
                  setNewResCategory(e.target.value as AdminManagedResource['category'])
                }
                className="h-9 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-3.5 text-xs text-[#303344]"
              >
                <option value="Campus">Campus</option>
                <option value="Clinical">Clinical</option>
                <option value="Financial">Financial</option>
                <option value="Emergency">Emergency</option>
              </select>
              <input
                type="text"
                value={newResContact}
                onChange={(e) => setNewResContact(e.target.value)}
                placeholder="Location or contact"
                className="h-9 rounded-full border border-[#EAE7F2] bg-[#FAF9FC] px-4 text-xs text-[#303344] placeholder:text-[#8C8FA3]"
              />
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#7663A8] px-4 text-xs font-semibold text-white transition hover:bg-[#655296]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Resource</span>
              </button>
            </form>

            <ul className="grid gap-3 sm:grid-cols-2">
              {adminResources.map((res) => (
                <li
                  key={res.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAE7F2] bg-[#FAF9FC] px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[#303344]">
                        {res.title}
                      </span>
                      <span className="rounded-full bg-[#FFF9E6] border border-[#EDE1BA] px-2 py-0.5 text-[10px] font-semibold text-[#7D6628]">
                        {res.category}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#5C6073]">
                      {res.contact} · {res.availability}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleResourceStatus(res.id);
                      showBanner(
                        `Resource "${res.title}" set to ${res.status === 'Published' ? 'Draft' : 'Published'}.`
                      );
                    }}
                    className={`h-8 shrink-0 rounded-full px-3.5 text-xs font-semibold transition ${
                      res.status === 'Published'
                        ? 'bg-[#EAF2EB] text-[#4E745E]'
                        : 'border border-[#EAE7F2] bg-[#FFFFFF] text-[#5C6073]'
                    }`}
                  >
                    {res.status}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
