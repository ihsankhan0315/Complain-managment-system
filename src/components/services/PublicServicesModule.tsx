import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Eye,
  MapPin,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { SERVICE_CATEGORIES } from '../../data/constants';
import { ServiceCategory, ServiceRequest, ServiceStatus } from '../../types/models';
import { ConfirmationDialog } from '../ui/ConfirmationDialog';
import { Modal } from '../ui/Modal';
import { ServiceStatusBadge } from '../ui/StatusBadge';

export const PublicServicesModule: React.FC = () => {
  const {
    currentUser,
    serviceRequests,
    departments,
    citizens,
    createServiceRequest,
    updateServiceRequest,
    deleteServiceRequest,
  } = useCivicFlow();

  const isCitizen = currentUser?.role === 'Citizen';
  const isAdmin = currentUser?.role === 'Administrator';

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [viewingId, setViewingId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ServiceRequest | null>(null);

  // Create form
  const [citizenId, setCitizenId] = useState(
    isCitizen ? currentUser?.citizenId || '' : citizens[0]?.citizenId || ''
  );
  const [citizenName, setCitizenName] = useState(
    isCitizen ? currentUser?.name || '' : citizens[0]?.fullName || ''
  );
  const [serviceCategory, setServiceCategory] = useState<ServiceCategory>('Road Repair');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [formError, setFormError] = useState('');

  // Update form inside detail view
  const viewingReq = viewingId
    ? serviceRequests.find((s) => s.requestId === viewingId) || null
    : null;

  const [nextStatus, setNextStatus] = useState<ServiceStatus>('Scheduled');
  const [nextDeptId, setNextDeptId] = useState('DEPT-01');
  const [scheduledDate, setScheduledDate] = useState('');
  const [updateNotes, setUpdateNotes] = useState('');

  const openDetails = (req: ServiceRequest) => {
    setViewingId(req.requestId);
    setNextStatus(req.status);
    setNextDeptId(req.departmentId || departments[0]?.departmentId || '');
    setScheduledDate(req.scheduledDate || '');
    setUpdateNotes(req.notes || '');
  };

  const baseList = useMemo(() => {
    if (isCitizen && currentUser) {
      return serviceRequests.filter(
        (s) => s.citizenId === currentUser.citizenId || s.citizenName === currentUser.name
      );
    }
    return serviceRequests;
  }, [serviceRequests, isCitizen, currentUser]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseList.filter((s) => {
      if (catFilter !== 'All' && s.serviceCategory !== catFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.requestId.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.citizenName.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q)
      );
    });
  }, [baseList, search, catFilter, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !location.trim() || !citizenName.trim()) {
      setFormError('Please fill in all required service request fields.');
      return;
    }
    createServiceRequest({
      citizenId,
      citizenName,
      serviceCategory,
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
    });
    setCreateOpen(false);
    setTitle('');
    setDescription('');
    setLocation('');
    setFormError('');
  };

  if (viewingReq) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setViewingId(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#2563EB]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Public Services</span>
        </button>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8 space-y-6">
            <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="font-mono text-xs font-bold text-[#2563EB]">
                    {viewingReq.requestId}
                  </span>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                    {viewingReq.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {viewingReq.serviceCategory} · Requested by {viewingReq.citizenName}
                  </p>
                </div>
                <ServiceStatusBadge status={viewingReq.status} />
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 py-4 border-b border-slate-100 dark:border-slate-800">
                {viewingReq.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-slate-400">Location</p>
                    <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                      {viewingReq.location}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Wrench className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-slate-400">Assigned Unit</p>
                    <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                      {viewingReq.departmentName}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-slate-400">Scheduled Date</p>
                    <p className="font-mono font-medium text-slate-900 dark:text-white mt-0.5">
                      {viewingReq.scheduledDate || 'Not yet scheduled'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
                Service History
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {viewingReq.history.map((h, i) => (
                  <div key={i} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <ServiceStatusBadge status={h.status} />
                        <span className="text-slate-500 dark:text-slate-400">by {h.actor}</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 mt-1.5">{h.note}</p>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0">{h.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="xl:col-span-4">
            {isAdmin ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateServiceRequest(viewingReq.requestId, {
                    status: nextStatus,
                    departmentId: nextDeptId,
                    scheduledDate: scheduledDate || undefined,
                    notes: updateNotes,
                  });
                }}
                className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Update Service Dispatch
                </h3>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Assigned Department
                  </label>
                  <select
                    value={nextDeptId}
                    onChange={(e) => setNextDeptId(e.target.value)}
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
                    Service Status
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ServiceStatus)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="Requested">Requested</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Scheduled Date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Service Notes
                  </label>
                  <textarea
                    rows={3}
                    value={updateNotes}
                    onChange={(e) => setUpdateNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 px-4 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg"
                >
                  Save Service Update
                </button>
              </form>
            ) : (
              <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-xs text-slate-600 dark:text-slate-300">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Current Dispatch Notes
                </h3>
                <p>{viewingReq.notes}</p>
              </div>
            )}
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
            Public Service Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Schedule and track preventive city maintenance, sanitation, and infrastructure service
            requests
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Service Request</span>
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
            placeholder="Search by Service ID, title, citizen, or location..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          aria-label="Filter by service category"
          className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
        >
          <option value="All">All Service Categories</option>
          {SERVICE_CATEGORIES.map((sc) => (
            <option key={sc} value={sc}>
              {sc}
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
          <option value="Requested">Requested</option>
          <option value="Scheduled">Scheduled</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Request ID</th>
                <th className="py-3 px-4">Service Category</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Citizen</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Request Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No service requests match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.requestId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-semibold text-[#142B4A] dark:text-blue-300 whitespace-nowrap">
                      {s.requestId}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {s.serviceCategory}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white max-w-[220px] truncate">
                      {s.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {s.citizenName}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {s.departmentName}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {s.requestDate}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <ServiceStatusBadge status={s.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetails(s)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40"
                          title="Inspect Service Request"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(s)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            title="Delete Request"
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

      {/* Create Service Modal */}
      <Modal
        open={createOpen}
        title="Register Public Service Request"
        subtitle="Creates a scheduled municipal service ticket (ServiceRequest)."
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          {!isCitizen && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Citizen
              </label>
              <select
                value={citizenId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setCitizenId(cid);
                  const found = citizens.find((c) => c.citizenId === cid);
                  if (found) setCitizenName(found.fullName);
                }}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {citizens.map((c) => (
                  <option key={c.citizenId} value={c.citizenId}>
                    {c.citizenId} — {c.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Service Category *
            </label>
            <select
              value={serviceCategory}
              onChange={(e) => setServiceCategory(e.target.value as ServiceCategory)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              {SERVICE_CATEGORIES.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Request Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Preventive catch basin cleaning"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Location *
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Street address or landmark"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description *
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
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] rounded-lg"
            >
              Submit Request
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Service Request"
        message={`Delete service request ${deleteTarget?.requestId}?`}
        confirmLabel="Delete Request"
        onConfirm={() => {
          if (deleteTarget) deleteServiceRequest(deleteTarget.requestId);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
