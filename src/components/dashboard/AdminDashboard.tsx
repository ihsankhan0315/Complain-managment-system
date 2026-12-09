import React from 'react';
import {
  Activity,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  Users,
  Wrench,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { buildMonthlyTrend } from '../../data/constants';
import {
  CategoryDoughnutChart,
  ComplaintLineChart,
  StatusDistributionBars,
} from '../charts/AnalyticsCharts';
import { ComplaintStatusBadge, PriorityBadge } from '../ui/StatusBadge';

export const AdminDashboard: React.FC = () => {
  const {
    citizens,
    complaints,
    departments,
    activities,
    setActiveModule,
    openComplaintDetails,
  } = useCivicFlow();

  const pendingCount = complaints.filter((c) => c.status === 'Pending').length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  const resolutionRate =
    complaints.length > 0 ? Math.round((resolvedCount / complaints.length) * 100) : 0;

  const stats = [
    {
      label: 'Total Citizens',
      value: citizens.length,
      desc: 'Verified municipal residents',
      change: citizens.length > 0 ? 'Registered' : 'No records',
      positive: true,
      Icon: Users,
      onClick: () => setActiveModule('citizens'),
    },
    {
      label: 'Total Complaints',
      value: complaints.length,
      desc: 'All logged city grievances',
      change: complaints.length > 0 ? 'Live sync' : 'Queue clear',
      positive: true,
      Icon: ClipboardList,
      onClick: () => setActiveModule('complaints'),
    },
    {
      label: 'Pending Complaints',
      value: pendingCount,
      desc: 'Awaiting initial triage',
      change: pendingCount > 0 ? `${pendingCount} queued` : '0 pending',
      positive: pendingCount <= 3,
      Icon: Clock,
      onClick: () => setActiveModule('complaints'),
    },
    {
      label: 'In Progress',
      value: inProgressCount,
      desc: 'Active field crew dispatch',
      change: inProgressCount > 0 ? 'Active' : 'Idle',
      positive: true,
      Icon: Wrench,
      onClick: () => setActiveModule('complaints'),
    },
    {
      label: 'Resolved Complaints',
      value: resolvedCount,
      desc: 'Verified closed resolutions',
      change: `${resolutionRate}% rate`,
      positive: true,
      Icon: CheckCircle2,
      onClick: () => setActiveModule('reports'),
    },
    {
      label: 'Registered Departments',
      value: departments.length,
      desc: 'Operational civic divisions',
      change: 'Operational',
      positive: true,
      Icon: Building2,
      onClick: () => setActiveModule('departments'),
    },
  ];

  const recentComplaints = complaints.slice(0, 6);
  const monthlyTrend = buildMonthlyTrend(complaints);

  const departmentPerformance = departments.map((dept) => {
    const assigned = complaints.filter((c) => c.departmentId === dept.departmentId);
    const resolved = assigned.filter((c) => c.status === 'Resolved').length;
    const rate = assigned.length > 0 ? Math.round((resolved / assigned.length) * 100) : 0;
    return {
      ...dept,
      assignedCount: assigned.length,
      resolvedCount: resolved,
      rate,
    };
  });

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Welcome back, Administrator
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Monitor city services, manage complaints, and improve public service delivery.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('reports')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            View Reports
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('register-complaint')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Register Complaint</span>
          </button>
        </div>
      </div>

      {/* 6 Statistical Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {stats.map(({ label, value, desc, change, positive, Icon, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="text-left bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-[#2563EB]/60 transition-colors group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#F5F7FB] dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center text-[#142B4A] dark:text-blue-400">
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`font-mono tabular-nums text-xs font-medium ${
                  positive
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {change}
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              <p className="font-mono tabular-nums text-3xl font-bold text-slate-900 dark:text-white">
                {value}
              </p>
              <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-[#2563EB] transition-colors" />
            </div>

            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-1">
              {label}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
          </button>
        ))}
      </div>

      {/* Analytics & Categories */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Complaint Analytics
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monthly complaint intake vs. verified resolutions (Last 6 months)
              </p>
            </div>
          </div>
          <ComplaintLineChart data={monthlyTrend} />
        </div>

        <div className="xl:col-span-5 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Complaint Categories
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Distribution across municipal service areas
            </p>
          </div>
          <CategoryDoughnutChart complaints={complaints} />
        </div>
      </div>

      {/* Status Distribution + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Complaint Status Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current lifecycle breakdown across active records
            </p>
          </div>
          <StatusDistributionBars complaints={complaints} />
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Recent Activities
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Administrative and field operations timeline
              </p>
            </div>
            <Activity className="w-4 h-4 text-slate-400" />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {activities.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No operational activity logged yet. Actions will appear here in real time.
              </p>
            ) : (
              activities.slice(0, 5).map((act) => (
                <div key={act.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {act.action}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {act.detail}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">By {act.actor}</p>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                    {act.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Complaints Table */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Complaints
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Latest civic complaints requiring triage or active monitoring
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('complaints')}
            className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
          >
            View All Complaints
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Complaint ID</th>
                <th className="py-3 px-4">Citizen Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Submission Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {recentComplaints.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No complaints registered yet. Citizens can submit grievances or click Register Complaint above.
                  </td>
                </tr>
              ) : (
                recentComplaints.map((c) => (
                  <tr
                    key={c.complaintId}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#142B4A] dark:text-blue-300 whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {c.citizenName}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.category}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.departmentName}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {c.submissionDate}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <ComplaintStatusBadge status={c.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openComplaintDetails(c.complaintId)}
                        className="px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-md transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Department Performance */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Department Performance
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assigned caseloads, resolved records, and resolution rate across divisions
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('departments')}
            className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
          >
            Manage Departments
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Head</th>
                <th className="py-3 px-4 text-right">Assigned Complaints</th>
                <th className="py-3 px-4 text-right">Resolved Complaints</th>
                <th className="py-3 px-4 w-52">Resolution Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {departmentPerformance.map((d) => (
                <tr key={d.departmentId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {d.departmentName}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {d.departmentHead}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {d.assignedCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                    {d.resolvedCount}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2563EB] rounded-full"
                          style={{ width: `${d.rate}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200 w-9 text-right">
                        {d.rate}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
