import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  FilePlus2,
  Search,
  Wrench,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { ComplaintStatusBadge, PriorityBadge, ServiceStatusBadge } from '../ui/StatusBadge';

export const CitizenDashboard: React.FC = () => {
  const {
    currentUser,
    complaints,
    serviceRequests,
    setActiveModule,
    openComplaintDetails,
    setGlobalSearch,
  } = useCivicFlow();

  const [trackInput, setTrackInput] = useState('');

  const citizenId = currentUser?.citizenId || 'CIT-1001';
  const myComplaints = complaints.filter(
    (c) => c.citizenId === citizenId || c.citizenName === currentUser?.name
  );
  const myServices = serviceRequests.filter(
    (s) => s.citizenId === citizenId || s.citizenName === currentUser?.name
  );

  const activeComplaints = myComplaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Rejected'
  ).length;
  const resolvedComplaints = myComplaints.filter((c) => c.status === 'Resolved').length;

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    setGlobalSearch(trackInput.trim());
    setActiveModule('tracking');
  };

  return (
    <div className="space-y-6">
      {/* Citizen Hero Header */}
      <div className="bg-[#142B4A] dark:bg-[#111C31] border border-[#1E3B63] dark:border-slate-800 rounded-xl p-6 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-blue-200">
            Resident Portal · ID {citizenId}
          </p>
          <h2 className="font-display text-2xl font-bold mt-1">
            Welcome, {currentUser?.name}
          </h2>
          <p className="text-sm text-blue-100/85 mt-1.5">
            Report civic issues, request municipal public services, and monitor live resolution
            milestones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('register-complaint')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Register Complaint</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('public-services')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Wrench className="w-4 h-4" />
            <span>Request Service</span>
          </button>
        </div>
      </div>

      {/* Quick Track Bar */}
      <form
        onSubmit={handleQuickTrack}
        className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 shrink-0">
          <Compass className="w-4 h-4 text-[#2563EB]" />
          <span>Quick Track Complaint:</span>
        </div>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={trackInput}
            onChange={(e) => setTrackInput(e.target.value)}
            placeholder="Enter Complaint ID (e.g. CMP-2026-1041)"
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 text-xs font-semibold bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap"
        >
          Track Status
        </button>
      </form>

      {/* 4 Resident Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <ClipboardList className="w-5 h-5 text-[#2563EB] mb-3" />
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {myComplaints.length}
          </p>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            My Submitted Complaints
          </p>
        </div>

        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <Clock className="w-5 h-5 text-amber-600 mb-3" />
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {activeComplaints}
          </p>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Active / In Progress
          </p>
        </div>

        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-3" />
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {resolvedComplaints}
          </p>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Resolved Issues
          </p>
        </div>

        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <Wrench className="w-5 h-5 text-indigo-600 mb-3" />
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {myServices.length}
          </p>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Public Service Requests
          </p>
        </div>
      </div>

      {/* My Complaints & Service Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              My Complaints
            </h3>
            <button
              type="button"
              onClick={() => setActiveModule('complaints')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {myComplaints.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                You have not submitted any complaints yet.
              </div>
            ) : (
              myComplaints.map((c) => (
                <div
                  key={c.complaintId}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#142B4A] dark:text-blue-300">
                        {c.complaintId}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{c.category}</span>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="font-mono text-slate-400">{c.submissionDate}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white mt-1 truncate">
                      {c.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <PriorityBadge priority={c.priority} />
                    <ComplaintStatusBadge status={c.status} />
                    <button
                      type="button"
                      onClick={() => openComplaintDetails(c.complaintId)}
                      className="px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-md"
                    >
                      Timeline
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              My Service Requests
            </h3>
            <button
              type="button"
              onClick={() => setActiveModule('public-services')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Manage
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {myServices.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No public service requests submitted.
              </div>
            ) : (
              myServices.map((s) => (
                <div key={s.requestId} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#142B4A] dark:text-blue-300">
                      {s.requestId}
                    </span>
                    <ServiceStatusBadge status={s.status} />
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{s.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {s.serviceCategory} · {s.departmentName}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
