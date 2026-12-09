import React, { useMemo, useState } from 'react';
import {
  Building2,
  Eye,
  FilePlus2,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { COMPLAINT_CATEGORIES } from '../../data/constants';
import {
  Complaint,
  ComplaintStatus,
} from '../../types/models';
import { ConfirmationDialog } from '../ui/ConfirmationDialog';
import { Modal } from '../ui/Modal';
import { ComplaintStatusBadge, PriorityBadge } from '../ui/StatusBadge';

export const ComplaintsModule: React.FC = () => {
  const {
    currentUser,
    complaints,
    departments,
    employees,
    openComplaintDetails,
    setActiveModule,
    assignComplaint,
    updateComplaintStatus,
    deleteComplaint,
    globalSearch,
  } = useCivicFlow();

  const [search, setSearch] = useState(globalSearch);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'priority'>('newest');

  const [assignModalComplaint, setAssignModalComplaint] = useState<Complaint | null>(null);
  const [assignDeptId, setAssignDeptId] = useState('');
  const [assignEmpId, setAssignEmpId] = useState('');
  const [assignRemarks, setAssignRemarks] = useState('');

  const [statusModalComplaint, setStatusModalComplaint] = useState<Complaint | null>(null);
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('In Progress');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [resolutionText, setResolutionText] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Complaint | null>(null);

  const isCitizen = currentUser?.role === 'Citizen';
  const isDeptManager = currentUser?.role === 'Department Manager';
  const isAdmin = currentUser?.role === 'Administrator';

  const baseList = useMemo(() => {
    if (isCitizen && currentUser) {
      return complaints.filter(
        (c) => c.citizenId === currentUser.citizenId || c.citizenName === currentUser.name
      );
    }
    if (isDeptManager && currentUser?.departmentId) {
      return complaints.filter((c) => c.departmentId === currentUser.departmentId);
    }
    return complaints;
  }, [complaints, currentUser, isCitizen, isDeptManager]);

  const priorityRank: Record<string, number> = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  };

  const filtered = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return baseList
      .filter((c) => {
        if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
        if (priorityFilter !== 'All' && c.priority !== priorityFilter) return false;
        if (departmentFilter !== 'All' && c.departmentId !== departmentFilter) return false;
        if (statusFilter !== 'All' && c.status !== statusFilter) return false;
        if (!q) return true;
        return (
          c.complaintId.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.citizenName.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
        }
        return b.submissionDate.localeCompare(a.submissionDate);
      });
  }, [
    baseList,
    search,
    globalSearch,
    categoryFilter,
    priorityFilter,
    departmentFilter,
    statusFilter,
    sortBy,
  ]);

  const openAssignModal = (c: Complaint) => {
    setAssignModalComplaint(c);
    setAssignDeptId(c.departmentId || departments[0]?.departmentId || '');
    setAssignEmpId(c.assignedEmployeeId || '');
    setAssignRemarks(c.remarks || '');
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalComplaint || !assignDeptId) return;
    assignComplaint(assignModalComplaint.complaintId, assignDeptId, assignEmpId || undefined, assignRemarks);
    setAssignModalComplaint(null);
  };

  const openStatusModal = (c: Complaint) => {
    setStatusModalComplaint(c);
    setNextStatus(c.status);
    setStatusRemarks(c.remarks || '');
    setResolutionText(c.resolutionDetails || '');
  };

  const handleStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalComplaint) return;
    updateComplaintStatus(
      statusModalComplaint.complaintId,
      nextStatus,
      statusRemarks,
      resolutionText
    );
    setStatusModalComplaint(null);
  };

  const deptStaffOptions = employees.filter((e) => e.departmentId === assignDeptId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {isCitizen
              ? 'My Complaints'
              : isDeptManager
              ? `${currentUser?.departmentName} Complaints`
              : 'All Municipal Complaints'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {filtered.length} records shown · Filter by category, priority, department, and status
          </p>
        </div>

        {(isAdmin || isCitizen) && (
          <button
            type="button"
            onClick={() => setActiveModule('register-complaint')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Register New Complaint</span>
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Complaint ID (CMP-2026-...), title, citizen, or location..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'priority')}
            aria-label="Sort complaints"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="newest">Sort: Latest Date</option>
            <option value="priority">Sort: Highest Priority</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d.departmentId} value={d.departmentId}>
                {d.departmentName}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Complaint ID</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Citizen</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No complaints match the current filter selection.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.complaintId}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#142B4A] dark:text-blue-300 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openComplaintDetails(c.complaintId)}
                        className="hover:underline"
                      >
                        {c.complaintId}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white max-w-[220px] truncate">
                      {c.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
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
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openComplaintDetails(c.complaintId)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40"
                          title="View Details & Timeline"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openAssignModal(c)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                            title="Assign Department"
                          >
                            <Building2 className="w-4 h-4" />
                          </button>
                        )}
                        {(isAdmin || isDeptManager) && (
                          <button
                            type="button"
                            onClick={() => openStatusModal(c)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                            title="Update Status"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            title="Delete Complaint"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assign Department Modal */}
      <Modal
        open={Boolean(assignModalComplaint)}
        title={`Assign Complaint ${assignModalComplaint?.complaintId || ''}`}
        subtitle={assignModalComplaint?.title}
        onClose={() => setAssignModalComplaint(null)}
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target Department *
            </label>
            <select
              value={assignDeptId}
              onChange={(e) => {
                setAssignDeptId(e.target.value);
                setAssignEmpId('');
              }}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {departments.map((d) => (
                <option key={d.departmentId} value={d.departmentId}>
                  {d.departmentName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Assign Field Officer (Optional)
            </label>
            <select
              value={assignEmpId}
              onChange={(e) => setAssignEmpId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              <option value="">Unassigned / Department Queue</option>
              {deptStaffOptions.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.fullName} — {emp.designation}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Dispatch Remarks
            </label>
            <textarea
              rows={3}
              value={assignRemarks}
              onChange={(e) => setAssignRemarks(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              placeholder="Add operational instructions..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setAssignModalComplaint(null)}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg"
            >
              Confirm Assignment
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Status Modal */}
      <Modal
        open={Boolean(statusModalComplaint)}
        title={`Update Status — ${statusModalComplaint?.complaintId || ''}`}
        subtitle={statusModalComplaint?.title}
        onClose={() => setStatusModalComplaint(null)}
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Complaint Status *
            </label>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              <option value="Pending">Pending</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Administrative Remarks
            </label>
            <textarea
              rows={2}
              value={statusRemarks}
              onChange={(e) => setStatusRemarks(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              placeholder="Timeline step notes..."
            />
          </div>

          {(nextStatus === 'Resolved' || nextStatus === 'Rejected') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Resolution / Closure Summary
              </label>
              <textarea
                rows={3}
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                placeholder="Describe final action taken or reason for rejection..."
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStatusModalComplaint(null)}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg"
            >
              Update Status
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Complaint Record"
        message={`Permanently delete complaint ${deleteTarget?.complaintId} ("${deleteTarget?.title}")? This action cannot be undone.`}
        confirmLabel="Delete Complaint"
        onConfirm={() => {
          if (deleteTarget) deleteComplaint(deleteTarget.complaintId);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
