import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Edit3,
  Eye,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { Department } from '../../types/models';
import { ConfirmationDialog } from '../ui/ConfirmationDialog';
import { Modal } from '../ui/Modal';
import { ComplaintStatusBadge, PriorityBadge } from '../ui/StatusBadge';

export const DepartmentsModule: React.FC = () => {
  const {
    currentUser,
    departments,
    complaints,
    employees,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    assignComplaint,
    openComplaintDetails,
  } = useCivicFlow();

  const isAdmin = currentUser?.role === 'Administrator';

  const [viewingDeptId, setViewingDeptId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [selectedUnassignedId, setSelectedUnassignedId] = useState('');

  // Form fields
  const [departmentIdInput, setDepartmentIdInput] = useState('');
  const [departmentName, setDepartmentName] = useState('');
  const [departmentHead, setDepartmentHead] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [totalEmployees, setTotalEmployees] = useState(10);
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const openAdd = () => {
    setEditingDept(null);
    setDepartmentIdInput('');
    setDepartmentName('');
    setDepartmentHead('');
    setContactNumber('');
    setEmail('');
    setOfficeAddress('');
    setTotalEmployees(10);
    setDescription('');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (d: Department) => {
    setEditingDept(d);
    setDepartmentIdInput(d.departmentId);
    setDepartmentName(d.departmentName);
    setDepartmentHead(d.departmentHead);
    setContactNumber(d.contactNumber);
    setEmail(d.email);
    setOfficeAddress(d.officeAddress);
    setTotalEmployees(d.totalEmployees);
    setDescription(d.description);
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!departmentName.trim() || !departmentHead.trim() || !email.trim() || !contactNumber.trim()) {
      setFormError('Please fill in department name, head, email, and contact number.');
      return;
    }

    if (editingDept) {
      updateDepartment(editingDept.departmentId, {
        departmentName: departmentName.trim(),
        departmentHead: departmentHead.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim(),
        officeAddress: officeAddress.trim(),
        totalEmployees: Number(totalEmployees) || 0,
        description: description.trim(),
      });
    } else {
      addDepartment({
        departmentId: departmentIdInput.trim() || undefined,
        departmentName: departmentName.trim(),
        departmentHead: departmentHead.trim(),
        contactNumber: contactNumber.trim(),
        email: email.trim(),
        officeAddress: officeAddress.trim(),
        totalEmployees: Number(totalEmployees) || 0,
        description: description.trim(),
      });
    }
    setFormOpen(false);
  };

  const viewingDept = viewingDeptId
    ? departments.find((d) => d.departmentId === viewingDeptId) || null
    : null;

  if (viewingDept) {
    const deptComplaints = complaints.filter((c) => c.departmentId === viewingDept.departmentId);
    const resolved = deptComplaints.filter((c) => c.status === 'Resolved').length;
    const rate =
      deptComplaints.length > 0 ? Math.round((resolved / deptComplaints.length) * 100) : 0;
    const deptStaff = employees.filter((e) => e.departmentId === viewingDept.departmentId);
    const unassignedComplaints = complaints.filter((c) => !c.departmentId);

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setViewingDeptId(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#2563EB]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Departments</span>
        </button>

        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="font-mono text-xs font-semibold text-[#2563EB]">
                {viewingDept.departmentId}
              </span>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                {viewingDept.departmentName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Department Head: {viewingDept.departmentHead}
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => openEdit(viewingDept)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] text-white rounded-lg self-start"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Department</span>
              </button>
            )}
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 py-4 border-b border-slate-100 dark:border-slate-800">
            {viewingDept.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-xs">
            <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
              <Phone className="w-4 h-4 text-slate-400" />
              <span className="font-mono">{viewingDept.contactNumber}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>{viewingDept.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
              <MapPin className="w-4 h-4 text-slate-400" />
              <span>{viewingDept.officeAddress}</span>
            </div>
          </div>
        </div>

        {/* Dept Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Assigned Complaints</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {deptComplaints.length}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Resolved Cases</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-emerald-600 mt-1">
              {resolved}
            </p>
          </div>
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Resolution Rate</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#2563EB] mt-1">{rate}%</p>
          </div>
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Rostered Staff</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {deptStaff.length} / {viewingDept.totalEmployees}
            </p>
          </div>
        </div>

        {/* Quick Assign Unassigned Complaint */}
        {isAdmin && unassignedComplaints.length > 0 && (
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
              Route Pending Complaint to Unit:
            </span>
            <select
              value={selectedUnassignedId}
              onChange={(e) => setSelectedUnassignedId(e.target.value)}
              className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              <option value="">Select unassigned complaint...</option>
              {unassignedComplaints.map((uc) => (
                <option key={uc.complaintId} value={uc.complaintId}>
                  {uc.complaintId} — {uc.title} ({uc.category})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedUnassignedId}
              onClick={() => {
                if (selectedUnassignedId) {
                  assignComplaint(selectedUnassignedId, viewingDept.departmentId);
                  setSelectedUnassignedId('');
                }
              }}
              className="px-4 py-2 text-xs font-semibold bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] text-white rounded-lg disabled:opacity-50"
            >
              Assign to Department
            </button>
          </div>
        )}

        {/* Assigned Complaints Table */}
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Assigned Complaint Records
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Citizen</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {deptComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No complaints assigned to this department yet.
                    </td>
                  </tr>
                ) : (
                  deptComplaints.map((c) => (
                    <tr key={c.complaintId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-semibold text-[#142B4A] dark:text-blue-300">
                        {c.complaintId}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                        {c.title}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {c.citizenName}
                      </td>
                      <td className="py-3 px-4">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="py-3 px-4">
                        <ComplaintStatusBadge status={c.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openComplaintDetails(c.complaintId)}
                          className="text-[#2563EB] font-medium hover:underline"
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Municipal Departments
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {departments.length} operational civic divisions handling city infrastructure and
            public complaints
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Department</span>
          </button>
        )}
      </div>

      {/* Department Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {departments.map((d) => {
          const deptCases = complaints.filter((c) => c.departmentId === d.departmentId);
          const resolved = deptCases.filter((c) => c.status === 'Resolved').length;
          const rate = deptCases.length > 0 ? Math.round((resolved / deptCases.length) * 100) : 0;

          return (
            <div
              key={d.departmentId}
              className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#F5F7FB] dark:bg-slate-800 flex items-center justify-center text-[#142B4A] dark:text-blue-400">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    {d.departmentId}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-3">
                  {d.departmentName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Head: {d.departmentHead}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 line-clamp-2 leading-relaxed">
                  {d.description}
                </p>

                <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <p className="text-slate-400">Staff</p>
                    <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {d.totalEmployees}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Assigned</p>
                    <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5">
                      {deptCases.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Resolved</p>
                    <p className="font-mono tabular-nums font-semibold text-emerald-600 mt-0.5">
                      {rate}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setViewingDeptId(d.departmentId)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Department</span>
                </button>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(d)}
                      className="p-1.5 rounded-md text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                      title="Edit Department"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(d)}
                      className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      title="Delete Department"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        title={editingDept ? 'Edit Department' : 'Add Municipal Department'}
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
                Department Name *
              </label>
              <input
                type="text"
                value={departmentName}
                onChange={(e) => setDepartmentName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Department ID {editingDept ? '(Locked)' : '(Auto)'}
              </label>
              <input
                type="text"
                value={departmentIdInput}
                disabled={Boolean(editingDept)}
                onChange={(e) => setDepartmentIdInput(e.target.value)}
                placeholder="Auto e.g. DEPT-08"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Department Head *
              </label>
              <input
                type="text"
                value={departmentHead}
                onChange={(e) => setDepartmentHead(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Total Employees
              </label>
              <input
                type="number"
                min={1}
                value={totalEmployees}
                onChange={(e) => setTotalEmployees(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Contact Number *
              </label>
              <input
                type="text"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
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

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Office Address
            </label>
            <input
              type="text"
              value={officeAddress}
              onChange={(e) => setOfficeAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Department Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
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
              {editingDept ? 'Save Changes' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Department"
        message={`Remove ${deleteTarget?.departmentName} (${deleteTarget?.departmentId}) from active municipal departments?`}
        confirmLabel="Delete Department"
        onConfirm={() => {
          if (deleteTarget) deleteDepartment(deleteTarget.departmentId);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
