import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Circle,
  Compass,
  Lock,
  Mail,
  MapPin,
  Moon,
  Phone,
  Search,
  ShieldCheck,
  Sun,
  User as UserIcon,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import type { ComplaintStatus, ComplaintTimelineStep, PriorityLevel } from '../../types/models';
import { ComplaintStatusBadge, PriorityBadge } from '../ui/StatusBadge';

interface PublicTrackResult {
  complaintId: string;
  title: string;
  category: string;
  departmentName: string;
  priority: PriorityLevel;
  submissionDate: string;
  status: ComplaintStatus;
  resolutionDetails: string;
  timeline: ComplaintTimelineStep[];
}

export const LoginScreen: React.FC = () => {
  const {
    needsAdminSetup,
    authLoading,
    setupAdmin,
    loginWithCredentials,
    registerCitizenAccount,
    theme,
    toggleTheme,
  } = useCivicFlow();

  const [tab, setTab] = useState<'login' | 'register' | 'track'>('login');
  const [imgFailed, setImgFailed] = useState(false);

  // Admin first-run setup
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPhone, setSetupPhone] = useState('');

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Citizen signup form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regCity, setRegCity] = useState('');

  // Public tracker
  const [trackId, setTrackId] = useState('');
  const [trackResult, setTrackResult] = useState<PublicTrackResult | null>(null);
  const [trackNotFound, setTrackNotFound] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!setupName.trim() || !setupEmail.includes('@') || setupPassword.length < 8) {
      setError('Enter administrator name, valid email, and a password of at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await setupAdmin({
        name: setupName.trim(),
        email: setupEmail.trim(),
        password: setupPassword,
        phone: setupPhone.trim(),
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithCredentials(loginEmail.trim(), loginPassword);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (
      !regName.trim() ||
      !regEmail.includes('@') ||
      regPassword.length < 8 ||
      !regPhone.trim() ||
      !regAddress.trim() ||
      !regCity.trim()
    ) {
      setError('Complete all fields and choose a password of at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await registerCitizenAccount({
        fullName: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phoneNumber: regPhone.trim(),
        residentialAddress: regAddress.trim(),
        city: regCity.trim(),
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublicTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackNotFound('');
    setTrackResult(null);
    if (!trackId.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/track/${encodeURIComponent(trackId.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setTrackNotFound(data.error || 'Complaint ID not found.');
      } else {
        setTrackResult(data as PublicTrackResult);
      }
    } catch {
      setTrackNotFound('Unable to query complaint registry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F7FB] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100">
      {/* Left Architectural Panel */}
      <div className="relative lg:w-[46%] bg-[#142B4A] text-white flex flex-col justify-between p-8 lg:p-12 overflow-hidden min-h-[260px] lg:min-h-screen">
        {!imgFailed && (
          <img
            src="/src/assets/images/civic_city_hall_1796812984779.jpg"
            alt="CivicFlow Municipal Operations Center"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0D1E36] via-[#142B4A]/85 to-[#142B4A]/70"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#2563EB] flex items-center justify-center shadow-sm">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display text-xl font-bold tracking-tight block leading-none">
                CivicFlow
              </span>
              <span className="text-xs text-blue-200/80 block mt-1">
                Smart City Operations Suite
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>

        <div className="relative z-10 my-8 lg:my-0 max-w-lg">
          <p className="text-xs font-medium tracking-wide text-blue-200 mb-3">
            Municipal Complaint & Public Service Platform
          </p>
          <h1 className="font-display text-3xl lg:text-4xl font-bold leading-tight text-balance">
            Smarter Cities. Better Services. Stronger Communities.
          </h1>
          <p className="mt-4 text-sm lg:text-base text-slate-200/90 leading-relaxed">
            Live municipal grievance intake, inter-departmental dispatch, real-time citizen status
            updates, and C++17 server-backed persistence.
          </p>
        </div>

        <div className="relative z-10 text-xs text-blue-200/75 flex flex-wrap items-center gap-2">
          <span>CivicFlow Metropolitan Authority</span>
          <span aria-hidden="true">·</span>
          <span>Live Multi-User Municipal Portal</span>
        </div>
      </div>

      {/* Right Authentication / Setup / Public Tracking Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14 overflow-y-auto">
        <div className="w-full max-w-lg">
          {authLoading ? (
            <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500">
              Connecting to CivicFlow server...
            </div>
          ) : needsAdminSetup ? (
            <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#142B4A] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Initial Administrator Setup
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    No Administrator account exists yet. Create your primary municipal administrator
                    credentials to initialize CivicFlow.
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSetupAdmin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Administrator Full Name *
                  </label>
                  <input
                    type="text"
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    placeholder="e.g. Ihsanullah Saleem"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Administrator Email *
                  </label>
                  <input
                    type="email"
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Password (minimum 8 characters) *
                  </label>
                  <input
                    type="password"
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={setupPhone}
                    onChange={(e) => setSetupPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Creating Administrator...' : 'Claim Administrator Account'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Tab Switcher */}
              <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setError('');
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    tab === 'login'
                      ? 'bg-[#142B4A] text-white dark:bg-[#2563EB]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setError('');
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    tab === 'register'
                      ? 'bg-[#142B4A] text-white dark:bg-[#2563EB]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Citizen Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('track');
                    setError('');
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    tab === 'track'
                      ? 'bg-[#142B4A] text-white dark:bg-[#2563EB]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Track Complaint
                </button>
              </div>

              {tab === 'login' && (
                <form
                  onSubmit={handleLogin}
                  className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xs"
                >
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      Sign in to CivicFlow
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Enter your Administrator, Department Manager, or Citizen credentials.
                    </p>
                  </div>

                  {error && (
                    <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
                  >
                    {submitting ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>
              )}

              {tab === 'register' && (
                <form
                  onSubmit={handleRegister}
                  className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xs"
                >
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#2563EB]" />
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      Register Resident Account
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Create a verified citizen account to file complaints and request city services.
                  </p>

                  {error && (
                    <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Full Name *
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Full name"
                          className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Phone Number *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+92 300 0000000"
                          className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="citizen@mail.com"
                        className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Password (min 8 chars) *
                      </label>
                      <input
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create password"
                        className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Residential Address *
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={regAddress}
                          onChange={(e) => setRegAddress(e.target.value)}
                          placeholder="Street / House No."
                          className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        City / District *
                      </label>
                      <input
                        type="text"
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        placeholder="e.g. Northbridge"
                        className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
                  >
                    {submitting ? 'Creating Account...' : 'Register & Sign In'}
                  </button>
                </form>
              )}

              {tab === 'track' && (
                <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Compass className="w-5 h-5 text-[#2563EB]" />
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Public Complaint Status Lookup
                    </h2>
                  </div>
                  <form onSubmit={handlePublicTrack} className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={trackId}
                        onChange={(e) => setTrackId(e.target.value)}
                        placeholder="Enter Complaint ID (CMP-2026-...)"
                        className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 text-xs font-semibold bg-[#142B4A] dark:bg-[#2563EB] text-white rounded-lg"
                    >
                      Track
                    </button>
                  </form>

                  {trackNotFound && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{trackNotFound}</span>
                    </div>
                  )}

                  {trackResult && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-[#2563EB]">
                            {trackResult.complaintId}
                          </span>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {trackResult.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {trackResult.category} · {trackResult.departmentName}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <PriorityBadge priority={trackResult.priority} />
                          <ComplaintStatusBadge status={trackResult.status} />
                        </div>
                      </div>

                      <ol className="space-y-3">
                        {trackResult.timeline.map((step, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-xs">
                            {step.completed ? (
                              step.step === 'Complaint Rejected' ? (
                                <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                              )
                            ) : (
                              <Circle className="w-4 h-4 text-slate-300 dark:text-slate-700 shrink-0 mt-0.5" />
                            )}
                            <div className="flex-1">
                              <div className="flex justify-between gap-2">
                                <span className="font-medium text-slate-900 dark:text-white">
                                  {step.step}
                                </span>
                                {step.timestamp && (
                                  <span className="font-mono text-[11px] text-slate-400">
                                    {step.timestamp}
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-500 dark:text-slate-400">{step.note}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
