import React, { useMemo, useState } from 'react';
import { Calendar, Download, Printer } from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { buildMonthlyTrend, COMPLAINT_CATEGORIES } from '../../data/constants';
import { exportToCsv, formatTodayDate } from '../../services/storageService';
import {
  CategoryDoughnutChart,
  ComplaintLineChart,
} from '../charts/AnalyticsCharts';
import { ComplaintStatusBadge } from '../ui/StatusBadge';

type DateRangePreset = 'all' | 'today' | '7d' | '30d' | 'month' | 'custom';

export const ReportsModule: React.FC = () => {
  const { complaints, departments, employees, pushToast } = useCivicFlow();

  const todayStr = formatTodayDate();
  const [preset, setPreset] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState(`${todayStr.slice(0, 7)}-01`);
  const [customEnd, setCustomEnd] = useState(todayStr);

  const filteredComplaints = useMemo(() => {
    const refDate = new Date(`${todayStr}T00:00:00`);
    const monthPrefix = todayStr.slice(0, 7);
    return complaints.filter((c) => {
      const cDate = new Date(`${c.submissionDate}T00:00:00`);
      if (preset === 'today') {
        return c.submissionDate === todayStr;
      }
      if (preset === '7d') {
        const cutoff = new Date(refDate);
        cutoff.setDate(cutoff.getDate() - 7);
        return cDate >= cutoff;
      }
      if (preset === '30d') {
        const cutoff = new Date(refDate);
        cutoff.setDate(cutoff.getDate() - 30);
        return cDate >= cutoff;
      }
      if (preset === 'month') {
        return c.submissionDate.startsWith(monthPrefix);
      }
      if (preset === 'custom') {
        return c.submissionDate >= customStart && c.submissionDate <= customEnd;
      }
      return true;
    });
  }, [complaints, preset, customStart, customEnd, todayStr]);

  const monthlyTrend = useMemo(() => buildMonthlyTrend(filteredComplaints), [filteredComplaints]);

  const totalCount = filteredComplaints.length;
  const resolvedCount = filteredComplaints.filter((c) => c.status === 'Resolved').length;
  const pendingCount = filteredComplaints.filter((c) => c.status === 'Pending').length;
  const activeCount = filteredComplaints.filter(
    (c) => c.status === 'Assigned' || c.status === 'In Progress'
  ).length;
  const resolutionRate = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;

  const deptReport = departments.map((d) => {
    const list = filteredComplaints.filter((c) => c.departmentId === d.departmentId);
    const res = list.filter((c) => c.status === 'Resolved').length;
    const pend = list.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected').length;
    const pct = list.length > 0 ? Math.round((res / list.length) * 100) : 0;
    return {
      departmentId: d.departmentId,
      departmentName: d.departmentName,
      head: d.departmentHead,
      total: list.length,
      resolved: res,
      open: pend,
      rate: pct,
    };
  });

  const categoryReport = COMPLAINT_CATEGORIES.map((cat) => {
    const list = filteredComplaints.filter((c) => c.category === cat);
    const res = list.filter((c) => c.status === 'Resolved').length;
    return { category: cat, total: list.length, resolved: res };
  });

  const handleExportCsv = () => {
    exportToCsv(
      `civicflow-report-${preset}.csv`,
      [
        'Complaint ID',
        'Citizen',
        'Title',
        'Category',
        'Department',
        'Priority',
        'Submission Date',
        'Status',
      ],
      filteredComplaints.map((c) => [
        c.complaintId,
        c.citizenName,
        c.title,
        c.category,
        c.departmentName,
        c.priority,
        c.submissionDate,
        c.status,
      ])
    );
    pushToast({
      type: 'success',
      title: 'CSV report exported',
      description: `Downloaded ${filteredComplaints.length} complaint records.`,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Reports & Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Comprehensive municipal performance reporting, category analytics, and exportable audit
            logs
          </p>
        </div>

        <div className="flex items-center gap-2.5 no-print shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          <Calendar className="w-4 h-4 text-slate-400 mr-1" />
          {(
            [
              { id: 'all', label: 'All Time' },
              { id: 'today', label: 'Today' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'month', label: 'This Month' },
              { id: 'custom', label: 'Custom Date Range' },
            ] as { id: DateRangePreset; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreset(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                preset === item.id
                  ? 'bg-[#142B4A] text-white dark:bg-[#2563EB]'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
        )}
      </div>

      {/* Summary Report Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Complaints Report</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {totalCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">In selected reporting window</p>
        </div>
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Resolved Complaints Report</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-emerald-600 mt-1">
            {resolvedCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">{resolutionRate}% closure rate</p>
        </div>
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pending Complaints Report</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-amber-600 mt-1">
            {pendingCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Awaiting initial triage</p>
        </div>
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Dispatches</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#2563EB] mt-1">
            {activeCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Assigned or in progress</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Monthly Complaint Statistics
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            6-month municipal submission vs. resolution volume
          </p>
          <ComplaintLineChart data={monthlyTrend} />
        </div>
        <div className="xl:col-span-5 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-1">
            Category-Wise Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Filtered distribution across civic categories
          </p>
          <CategoryDoughnutChart complaints={filteredComplaints} />
        </div>
      </div>

      {/* Department Performance Report & Category Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Department Performance Report
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-right">Assigned</th>
                  <th className="py-3 px-4 text-right">Resolved</th>
                  <th className="py-3 px-4 text-right">Open</th>
                  <th className="py-3 px-4 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {deptReport.map((r) => (
                  <tr key={r.departmentId}>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                      {r.departmentName}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.total}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-600">
                      {r.resolved}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-600">
                      {r.open}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {r.rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Category-Wise Summary
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {categoryReport.map((cr) => (
                  <tr key={cr.category}>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                      {cr.category}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{cr.total}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-600">
                      {cr.resolved}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Employee Performance Overview */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Employee Performance Overview
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4 text-right">Tasks Assigned</th>
                <th className="py-3 px-4 text-right">Tasks Resolved</th>
                <th className="py-3 px-4 text-right">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {employees.map((e) => {
                const pct =
                  e.assignedTasksCount > 0
                    ? Math.round((e.resolvedTasksCount / e.assignedTasksCount) * 100)
                    : 0;
                return (
                  <tr key={e.employeeId}>
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {e.fullName}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {e.departmentName}
                    </td>
                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">
                      {e.designation}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {e.assignedTasksCount}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-600">
                      {e.resolvedTasksCount}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {pct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Filtered Record Ledger */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Filtered Complaint Ledger ({filteredComplaints.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Complaint ID</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredComplaints.map((c) => (
                <tr key={c.complaintId}>
                  <td className="py-2.5 px-4 font-mono font-semibold">{c.complaintId}</td>
                  <td className="py-2.5 px-4 font-medium">{c.title}</td>
                  <td className="py-2.5 px-4">{c.category}</td>
                  <td className="py-2.5 px-4">{c.departmentName}</td>
                  <td className="py-2.5 px-4 font-mono">{c.submissionDate}</td>
                  <td className="py-2.5 px-4">
                    <ComplaintStatusBadge status={c.status} />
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
