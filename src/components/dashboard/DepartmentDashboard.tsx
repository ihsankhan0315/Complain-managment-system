import React from 'react';
import { CheckCircle2, ClipboardList, Clock, Users, Wrench } from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { ComplaintStatusBadge, EmploymentStatusBadge, PriorityBadge } from '../ui/StatusBadge';

export const DepartmentDashboard: React.FC = () => {
  const {
    currentUser,
    complaints,
    employees,
    updateComplaintStatus,
    openComplaintDetails,
    setActiveModule,
  } = useCivicFlow();

  const deptId = currentUser?.departmentId || 'DEPT-01';
  const deptName = currentUser?.departmentName || 'Road Maintenance Department';

  const deptComplaints = complaints.filter((c) => c.departmentId === deptId);
  const deptStaff = employees.filter((e) => e.departmentId === deptId);

  const assignedCount = deptComplaints.filter((c) => c.status === 'Assigned').length;
  const inProgressCount = deptComplaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = deptComplaints.filter((c) => c.status === 'Resolved').length;

  const cards = [
    {
      label: 'Department Caseload',
      value: deptComplaints.length,
      sub: 'Total complaints routed to unit',
      Icon: ClipboardList,
    },
    {
      label: 'Awaiting Crew Start',
      value: assignedCount,
      sub: 'Newly assigned cases',
      Icon: Clock,
    },
    {
      label: 'Active Field Work',
      value: inProgressCount,
      sub: 'Currently in progress',
      Icon: Wrench,
    },
    {
      label: 'Resolved Cases',
      value: resolvedCount,
      sub: `${deptStaff.length} staff members in unit`,
      Icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {deptName}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Department operations console for {currentUser?.name}. Update field statuses and manage
            unit staff.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('staff')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Users className="w-4 h-4" />
            <span>Manage Unit Staff</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('complaints')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            All Complaints
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, sub, Icon }) => (
          <div
            key={label}
            className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-center text-[#2563EB] dark:text-blue-400 mb-3">
              <Icon className="w-4 h-4" />
            </div>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
              {value}
            </p>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
              {label}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Departmental Queue */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Department Complaint Queue
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update complaint work progress directly or open full details
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Complaint ID</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {deptComplaints.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No complaints are currently assigned to {deptName}.
                  </td>
                </tr>
              ) : (
                deptComplaints.map((c) => (
                  <tr key={c.complaintId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#142B4A] dark:text-blue-300 whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white max-w-xs truncate">
                      {c.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.location}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <ComplaintStatusBadge status={c.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {c.status === 'Assigned' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateComplaintStatus(
                              c.complaintId,
                              'In Progress',
                              'Field crew mobilized by department.'
                            )
                          }
                          className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-md font-medium hover:bg-indigo-100 transition-colors"
                        >
                          Start Work
                        </button>
                      )}
                      {c.status === 'In Progress' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateComplaintStatus(
                              c.complaintId,
                              'Resolved',
                              'Department field inspection verified complete.',
                              'Resolved by departmental field crew.'
                            )
                          }
                          className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-md font-medium hover:bg-emerald-100 transition-colors"
                        >
                          Mark Resolved
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openComplaintDetails(c.complaintId)}
                        className="px-2.5 py-1 text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-md font-medium"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Department Staff Roster */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Unit Personnel
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {deptStaff.map((emp) => (
            <div
              key={emp.employeeId}
              className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {emp.fullName}{' '}
                  <span className="font-mono text-slate-400 font-normal">({emp.employeeId})</span>
                </p>
                <p className="text-slate-500 dark:text-slate-400">{emp.designation}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  {emp.resolvedTasksCount}/{emp.assignedTasksCount} tasks resolved
                </span>
                <EmploymentStatusBadge status={emp.employmentStatus} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
