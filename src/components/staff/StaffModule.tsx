import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  ClipboardCheck,
  Edit3,
  Eye,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { formatTodayDate } from '../../services/storageService';
import { Employee, EmploymentStatus } from '../../types/models';
import { ConfirmationDialog } from '../ui/ConfirmationDialog';
import { Modal } from '../ui/Modal';
import { EmploymentStatusBadge } from '../ui/StatusBadge';

export const StaffModule: React.FC = () => {
  const {
    currentUser,
    employees,
    departments,
    complaints,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    assignTaskToEmployee,
    openComplaintDetails,
  } = useCivicFlow();

  const isDeptManager = currentUser?.role === 'Department Manager';

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState(
    isDeptManager && currentUser?.departmentId ? currentUser.departmentId : 'All'
  );
  const [statusFilter, setStatusFilter] = useState('All');

  const [viewingEmpId, setViewingEmpId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [taskInput, setTaskInput] = useState('');

  // Employee Form
  const [employeeIdInput, setEmployeeIdInput] = useState('');
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState(
    isDeptManager && currentUser?.departmentId
      ? currentUser.departmentId
      : departments[0]?.departmentId || 'DEPT-01'
  );
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [joiningDate, setJoiningDate] = useState(formatTodayDate());
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>('Active');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (deptFilter !== 'All' && e.departmentId !== deptFilter) return false;
      if (statusFilter !== 'All' && e.employmentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.employeeId.toLowerCase().includes(q) ||
        e.designation.toLowerCase().includes(q) ||
        e.departmentName.toLowerCase().includes(q)
      );
    });
  }, [employees, search, deptFilter, statusFilter]);

  const openAdd = () => {
    setEditingEmp(null);
    setEmployeeIdInput('');
    setFullName('');
    setDesignation('');
    setDepartmentId(
      isDeptManager && currentUser?.departmentId
        ? currentUser.departmentId
        : departments[0]?.departmentId || 'DEPT-01'
    );
    setPhoneNumber('');
    setEmail('');
    setJoiningDate(formatTodayDate());
    setEmploymentStatus('Active');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingEmp(emp);
    setEmployeeIdInput(emp.employeeId);
    setFullName(emp.fullName);
    setDesignation(emp.designation);
    setDepartmentId(emp.departmentId);
    setPhoneNumber(emp.phoneNumber);
    setEmail(emp.email);
    setJoiningDate(emp.joiningDate);
    setEmploymentStatus(emp.employmentStatus);
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !designation.trim() || !email.trim() || !phoneNumber.trim()) {
      setFormError('Please fill in all required employee details.');
      return;
    }
    const dept = departments.find((d) => d.departmentId === departmentId);
    const deptName = dept?.departmentName || 'General Operations';

    if (editingEmp) {
      updateEmployee(editingEmp.employeeId, {
        fullName: fullName.trim(),
        designation: designation.trim(),
        departmentId,
        departmentName: deptName,
        phoneNumber: phoneNumber.trim(),
        email: email.trim(),
        joiningDate,
        employmentStatus,
      });
    } else {
      addEmployee({
        employeeId: employeeIdInput.trim() || undefined,
        fullName: fullName.trim(),
        designation: designation.trim(),
        departmentId,
        departmentName: deptName,
        phoneNumber: phoneNumber.trim(),
        email: email.trim(),
        joiningDate,
        employmentStatus,
      });
    }
    setFormOpen(false);
  };

  const viewingEmp = viewingEmpId
    ? employees.find((e) => e.employeeId === viewingEmpId) || null
    : null;

  if (viewingEmp) {
    const empComplaints = complaints.filter(
      (c) => c.assignedEmployeeId === viewingEmp.employeeId
    );

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setViewingEmpId(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#2563EB]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Staff Directory</span>
        </button>

        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#2563EB]">
                  {viewingEmp.employeeId}
                </span>
                <EmploymentStatusBadge status={viewingEmp.employmentStatus} />
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {viewingEmp.fullName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {viewingEmp.designation} · {viewingEmp.departmentName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openEdit(viewingEmp)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] text-white rounded-lg self-start"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Employee</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 text-xs">
            <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>{viewingEmp.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
              <Phone className="w-4 h-4 text-slate-400" />
              <span className="font-mono">{viewingEmp.phoneNumber}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
              <Briefcase className="w-4 h-4 text-slate-400" />
              <span>Joined {viewingEmp.joiningDate}</span>
            </div>
          </div>
        </div>

        {/* Assign Responsibility */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!taskInput.trim()) return;
            assignTaskToEmployee(viewingEmp.employeeId, taskInput.trim());
            setTaskInput('');
          }}
          className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={taskInput}
            onChange={(e) => setTaskInput(e.target.value)}
            placeholder="Assign new field responsibility or inspection task..."
            className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] text-white rounded-lg whitespace-nowrap"
          >
            Assign Responsibility
          </button>
        </form>

        {/* Assigned Tasks & Work History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-3">
              Assigned Complaint Cases ({empComplaints.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {empComplaints.length === 0 ? (
                <p className="text-slate-500 py-4">No active complaints linked directly.</p>
              ) : (
                empComplaints.map((c) => (
                  <div key={c.complaintId} className="py-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-semibold text-[#2563EB]">
                        {c.complaintId}
                      </span>
                      <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                        {c.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openComplaintDetails(c.complaintId)}
                      className="text-[#2563EB] font-medium hover:underline shrink-0"
                    >
                      Open
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-3">
              Work History Log
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              {viewingEmp.workHistory.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Staff Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Register municipal personnel, assign operational duties, and monitor task completion
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Employee</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employees by ID, name, designation, or department..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />
        </div>

        {!isDeptManager && (
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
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
        )}

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by employment status"
          className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="On Leave">On Leave</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Staff Table */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Joining Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No staff records match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => (
                  <tr
                    key={emp.employeeId}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-[#142B4A] dark:text-blue-300 whitespace-nowrap">
                      {emp.employeeId}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {emp.fullName}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {emp.designation}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {emp.departmentName}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {emp.phoneNumber}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {emp.joiningDate}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <EmploymentStatusBadge status={emp.employmentStatus} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingEmpId(emp.employeeId)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40"
                          title="View Employee Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(emp)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          title="Edit Employee"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(emp)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          title="Remove Employee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Employee Modal */}
      <Modal
        open={formOpen}
        title={editingEmp ? 'Edit Employee Information' : 'Register Employee'}
        subtitle="Person -> Employee municipal staff record"
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Employee ID {editingEmp ? '(Locked)' : '(Auto)'}
              </label>
              <input
                type="text"
                value={employeeIdInput}
                disabled={Boolean(editingEmp)}
                onChange={(e) => setEmployeeIdInput(e.target.value)}
                placeholder="Auto e.g. EMP-209"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Designation *
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Field Operations Technician"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Department *
              </label>
              <select
                value={departmentId}
                disabled={isDeptManager}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
              >
                {departments.map((d) => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.departmentName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Joining Date *
              </label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Employment Status *
              </label>
              <select
                value={employmentStatus}
                onChange={(e) => setEmploymentStatus(e.target.value as EmploymentStatus)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg"
            >
              {editingEmp ? 'Save Employee' : 'Register Employee'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Remove Employee"
        message={`Remove ${deleteTarget?.fullName} (${deleteTarget?.employeeId}) from active staff?`}
        confirmLabel="Remove Employee"
        onConfirm={() => {
          if (deleteTarget) deleteEmployee(deleteTarget.employeeId);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
