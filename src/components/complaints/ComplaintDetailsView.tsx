import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  MapPin,
  User,
  XCircle,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { ComplaintStatus } from '../../types/models';
import { ComplaintStatusBadge, PriorityBadge } from '../ui/StatusBadge';

export const ComplaintDetailsView: React.FC = () => {
  const {
    currentUser,
    complaints,
    departments,
    employees,
    selectedComplaintId,
    setActiveModule,
    assignComplaint,
    updateComplaintStatus,
  } = useCivicFlow();

  const complaint =
    complaints.find((c) => c.complaintId === selectedComplaintId) || complaints[0];

  const [deptId, setDeptId] = useState(complaint?.departmentId || departments[0]?.departmentId || '');
  const [empId, setEmpId] = useState(complaint?.assignedEmployeeId || '');
  const [statusInput, setStatusInput] = useState<ComplaintStatus>(complaint?.status || 'Pending');
  const [remarksInput, setRemarksInput] = useState(complaint?.remarks || '');
  const [resolutionInput, setResolutionInput] = useState(complaint?.resolutionDetails || '');

  if (!complaint) {
    return (
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-300">No complaint selected.</p>
        <button
          type="button"
          onClick={() => setActiveModule('complaints')}
          className="mt-4 px-4 py-2 text-xs font-semibold bg-[#142B4A] text-white rounded-lg"
        >
          Return to Complaints
        </button>
      </div>
    );
  }

  const isAdmin = currentUser?.role === 'Administrator';
  const isDeptManager = currentUser?.role === 'Department Manager';
  const canManage = isAdmin || isDeptManager;

  const deptStaff = employees.filter((e) => e.departmentId === deptId);

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptId) return;
    assignComplaint(complaint.complaintId, deptId, empId || undefined, remarksInput);
  };

  const handleStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateComplaintStatus(
      complaint.complaintId,
      statusInput,
      remarksInput,
      resolutionInput
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setActiveModule('complaints')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#2563EB]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Complaints List</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Main Complaint Specification & Timeline */}
        <div className="xl:col-span-8 space-y-6">
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-[#2563EB]">
                    {complaint.complaintId}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{complaint.category}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1">
                  {complaint.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={complaint.priority} />
                <ComplaintStatusBadge status={complaint.status} />
              </div>
            </div>

            <div className="py-5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Issue Description
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {complaint.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 text-xs">
              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Reported By</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {complaint.citizenName} ({complaint.citizenId})
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Location</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {complaint.location}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Assigned Department</p>
                  <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                    {complaint.departmentName}
                    {complaint.assignedEmployeeName ? ` · ${complaint.assignedEmployeeName}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Submission Date</p>
                  <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {complaint.submissionDate}
                  </p>
                </div>
              </div>
            </div>

            {(complaint.remarks || complaint.resolutionDetails) && (
              <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                {complaint.remarks && (
                  <div>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Administrative Remarks:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">{complaint.remarks}</span>
                  </div>
                )}
                {complaint.resolutionDetails && (
                  <div>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Resolution Summary:{' '}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">
                      {complaint.resolutionDetails}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Visual Progress Timeline */}
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-5">
              Progress Timeline
            </h3>

            <ol className="relative space-y-6">
              {complaint.timeline.map((step, index) => {
                const isLast = index === complaint.timeline.length - 1;
                const isRejected = step.step === 'Complaint Rejected';
                return (
                  <li key={`${step.step}-${index}`} className="relative flex gap-4">
                    {!isLast && (
                      <span
                        className={`absolute left-[11px] top-6 bottom-[-24px] w-0.5 ${
                          step.completed
                            ? isRejected
                              ? 'bg-red-300 dark:bg-red-900'
                              : 'bg-[#2563EB]'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <div className="relative z-10 mt-0.5 shrink-0">
                      {step.completed ? (
                        isRejected ? (
                          <XCircle className="w-6 h-6 text-red-600 bg-white dark:bg-[#111C31] rounded-full" />
                        ) : (
                          <CheckCircle2 className="w-6 h-6 text-[#2563EB] bg-white dark:bg-[#111C31] rounded-full" />
                        )
                      ) : (
                        <Circle className="w-6 h-6 text-slate-300 dark:text-slate-700 bg-white dark:bg-[#111C31] rounded-full" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 pb-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            step.completed
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {step.step}
                        </p>
                        {step.timestamp && (
                          <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                            {step.timestamp}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {step.note}
                      </p>
                      {step.actor && (
                        <p className="text-[11px] text-slate-400 mt-1">Updated by {step.actor}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Right Administrative / Department Action Column */}
        <div className="xl:col-span-4 space-y-6">
          {canManage ? (
            <>
              {isAdmin && (
                <form
                  onSubmit={handleAssignSubmit}
                  className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
                >
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Department & Staff Assignment
                  </h3>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Department
                    </label>
                    <select
                      value={deptId}
                      onChange={(e) => {
                        setDeptId(e.target.value);
                        setEmpId('');
                      }}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      {departments.map((d) => (
                        <option key={d.departmentId} value={d.departmentId}>
                          {d.departmentName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Assigned Officer
                    </label>
                    <select
                      value={empId}
                      onChange={(e) => setEmpId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="">Unassigned</option>
                      {deptStaff.map((emp) => (
                        <option key={emp.employeeId} value={emp.employeeId}>
                          {emp.fullName} ({emp.designation})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 px-4 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg transition-colors"
                  >
                    Assign Department
                  </button>
                </form>
              )}

              <form
                onSubmit={handleStatusSubmit}
                className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Update Timeline & Status
                </h3>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Lifecycle Status
                  </label>
                  <select
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value as ComplaintStatus)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Assigned">Assigned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Administrative Remarks
                  </label>
                  <textarea
                    rows={3}
                    value={remarksInput}
                    onChange={(e) => setRemarksInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    placeholder="Operational update or crew note..."
                  />
                </div>

                {(statusInput === 'Resolved' || statusInput === 'Rejected') && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Resolution Details
                    </label>
                    <textarea
                      rows={3}
                      value={resolutionInput}
                      onChange={(e) => setResolutionInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      placeholder="Final resolution verification..."
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2 px-4 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors"
                >
                  Save Status & Update Timeline
                </button>
              </form>
            </>
          ) : (
            <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Citizen Status Summary
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                This complaint is tracked in real time as municipal departments review, dispatch,
                and resolve the issue. Use Complaint ID{' '}
                <span className="font-mono font-semibold">{complaint.complaintId}</span> in the
                Tracking Portal at any time.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
