import React, { useState } from 'react';
import { KeyRound, Moon, Save, ShieldCheck, Sun, UserPlus } from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { PriorityLevel } from '../../types/models';

export const SettingsModule: React.FC = () => {
  const {
    currentUser,
    settings,
    updateSettings,
    theme,
    toggleTheme,
    departments,
    managers,
    createDepartmentManager,
    setActiveModule,
  } = useCivicFlow();

  const isAdmin = currentUser?.role === 'Administrator';

  const [municipalityName, setMunicipalityName] = useState(settings.municipalityName);
  const [portalTagline, setPortalTagline] = useState(settings.portalTagline);
  const [autoAssignByCategory, setAutoAssignByCategory] = useState(
    settings.autoAssignByCategory
  );
  const [emailAlerts, setEmailAlerts] = useState(settings.emailAlerts);
  const [escalationAlerts, setEscalationAlerts] = useState(settings.escalationAlerts);
  const [dailyDigest, setDailyDigest] = useState(settings.dailyDigest);
  const [defaultPriority, setDefaultPriority] = useState<PriorityLevel>(
    settings.defaultPriority
  );

  // Manager Account Provisioning (Admin Only)
  const [mgrName, setMgrName] = useState('');
  const [mgrEmail, setMgrEmail] = useState('');
  const [mgrPassword, setMgrPassword] = useState('');
  const [mgrDeptId, setMgrDeptId] = useState(departments[0]?.departmentId || 'DEPT-01');
  const [mgrPhone, setMgrPhone] = useState('');
  const [mgrError, setMgrError] = useState('');
  const [mgrLoading, setMgrLoading] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    void updateSettings({
      municipalityName: municipalityName.trim() || settings.municipalityName,
      portalTagline: portalTagline.trim() || settings.portalTagline,
      autoAssignByCategory,
      emailAlerts,
      escalationAlerts,
      dailyDigest,
      defaultPriority,
    });
  };

  const handleCreateManager = async (e: React.FormEvent) => {
    e.preventDefault();
    setMgrError('');
    if (!mgrName.trim() || !mgrEmail.trim() || mgrPassword.length < 8 || !mgrDeptId) {
      setMgrError('Provide full name, valid email, department, and password (min 8 chars).');
      return;
    }
    setMgrLoading(true);
    try {
      await createDepartmentManager({
        name: mgrName.trim(),
        email: mgrEmail.trim(),
        password: mgrPassword,
        departmentId: mgrDeptId,
        phone: mgrPhone.trim(),
      });
      setMgrName('');
      setMgrEmail('');
      setMgrPassword('');
      setMgrPhone('');
    } catch (err) {
      setMgrError((err as Error).message);
    } finally {
      setMgrLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          System & Application Settings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Configure appearance, notification preferences, municipal defaults, and staff access
        </p>
      </div>

      {/* Account Summary Strip */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={currentUser?.avatar}
            alt={currentUser?.name}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover bg-[#142B4A]"
          />
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">{currentUser?.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentUser?.role} · {currentUser?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveModule('profile')}
          className="px-3.5 py-2 text-xs font-semibold text-[#2563EB] bg-blue-50 dark:bg-blue-950/40 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950/60 self-start sm:self-auto"
        >
          Manage Profile
        </button>
      </div>

      {/* Department Manager Account Provisioning (Admin Only) */}
      {isAdmin && (
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-[#2563EB]" />
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Department Manager Accounts
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Issue verified login credentials for municipal department heads
                </p>
              </div>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {managers.length} active
            </span>
          </div>

          {managers.length > 0 && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {managers.map((m) => (
                <div
                  key={m.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{m.name}</p>
                    <p className="text-slate-500 dark:text-slate-400">{m.email}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] font-medium">
                    {m.departmentName || m.departmentId}
                  </span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleCreateManager} className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            {mgrError && (
              <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {mgrError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Manager Full Name *
                </label>
                <input
                  type="text"
                  value={mgrName}
                  onChange={(e) => setMgrName(e.target.value)}
                  placeholder="Elena Vance"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Assigned Department *
                </label>
                <select
                  value={mgrDeptId}
                  onChange={(e) => setMgrDeptId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  {departments.map((d) => (
                    <option key={d.departmentId} value={d.departmentId}>
                      {d.departmentName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Official Email *
                </label>
                <input
                  type="email"
                  value={mgrEmail}
                  onChange={(e) => setMgrEmail(e.target.value)}
                  placeholder="manager@city.gov"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Initial Password (8+ chars) *
                </label>
                <input
                  type="password"
                  value={mgrPassword}
                  onChange={(e) => setMgrPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={mgrPhone}
                  onChange={(e) => setMgrPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={mgrLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg disabled:opacity-60"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{mgrLoading ? 'Provisioning...' : 'Create Manager Login'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Theme Settings */}
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Theme & Display
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Switch between Light Civic Surface and Dark Operations Console
          </p>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Color Appearance
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Currently using {theme === 'light' ? 'Light Mode' : 'Dark Mode'}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-4 h-4" />
                  <span>Enable Dark Mode</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4" />
                  <span>Enable Light Mode</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Application Preferences */}
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Application Preferences
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Municipality Name
              </label>
              <input
                type="text"
                value={municipalityName}
                onChange={(e) => setMunicipalityName(e.target.value)}
                disabled={!isAdmin}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Default Complaint Priority
              </label>
              <select
                value={defaultPriority}
                onChange={(e) => setDefaultPriority(e.target.value as PriorityLevel)}
                disabled={!isAdmin}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Portal Tagline
            </label>
            <input
              type="text"
              value={portalTagline}
              onChange={(e) => setPortalTagline(e.target.value)}
              disabled={!isAdmin}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
            />
          </div>

          <label className="flex items-center justify-between gap-4 pt-2 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Suggest Department Routing by Category
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically map service requests to matching municipal divisions
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoAssignByCategory}
              disabled={!isAdmin}
              onChange={(e) => setAutoAssignByCategory(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB]"
            />
          </label>
        </div>

        {/* Notification Preferences */}
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Notification Preferences
          </h3>

          {[
            {
              label: 'New Complaint Intake Alerts',
              desc: 'Notify when citizens register new municipal grievances',
              value: emailAlerts,
              setter: setEmailAlerts,
            },
            {
              label: 'Critical Priority Escalation Alerts',
              desc: 'Highlight critical infrastructure and utility outages immediately',
              value: escalationAlerts,
              setter: setEscalationAlerts,
            },
            {
              label: 'Daily Operations Summary Digest',
              desc: 'Compile daily resolution rate and backlog statistics',
              value: dailyDigest,
              setter: setDailyDigest,
            },
          ].map((pref) => (
            <label
              key={pref.label}
              className="flex items-center justify-between gap-4 py-1 cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{pref.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{pref.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={pref.value}
                disabled={!isAdmin}
                onChange={(e) => pref.setter(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB]"
              />
            </label>
          ))}
        </div>

        {/* System Information */}
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Live Production System Architecture
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70">
              <p className="text-slate-400">Core Engine</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                Compiled C++17 OOP Engine (cpp/civicflow_engine)
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70">
              <p className="text-slate-400">Persistence Layer</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                Server Disk Storage (cpp/data/*.dat & server_data)
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70">
              <p className="text-slate-400">Real-Time Transport</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                Role-Scoped Server-Sent Events (/api/events)
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70">
              <p className="text-slate-400">Authentication</p>
              <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                Server-Verified Salted Scrypt + Bearer Sessions
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg"
              >
                <Save className="w-4 h-4" />
                <span>Save System Settings</span>
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};

