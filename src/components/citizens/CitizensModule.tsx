import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { formatTodayDate } from '../../services/storageService';
import { Citizen } from '../../types/models';
import { ConfirmationDialog } from '../ui/ConfirmationDialog';
import { Modal } from '../ui/Modal';
import { ComplaintStatusBadge, PriorityBadge } from '../ui/StatusBadge';

export const CitizensModule: React.FC = () => {
  const {
    citizens,
    complaints,
    addCitizen,
    updateCitizen,
    deleteCitizen,
    openComplaintDetails,
    globalSearch,
  } = useCivicFlow();

  const [search, setSearch] = useState(globalSearch);
  const [cityFilter, setCityFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'name'>('newest');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCitizen, setEditingCitizen] = useState<Citizen | null>(null);
  const [viewingCitizenId, setViewingCitizenId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Citizen | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [citizenIdInput, setCitizenIdInput] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [city, setCity] = useState('');
  const [registrationDate, setRegistrationDate] = useState(formatTodayDate());
  const [formError, setFormError] = useState('');

  const cities = useMemo(() => {
    const unique = Array.from(new Set(citizens.map((c) => c.city))).sort();
    return ['All', ...unique];
  }, [citizens]);

  const filteredCitizens = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return citizens
      .filter((c) => {
        if (cityFilter !== 'All' && c.city !== cityFilter) return false;
        if (!q) return true;
        return (
          c.fullName.toLowerCase().includes(q) ||
          c.citizenId.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortOrder === 'name') return a.fullName.localeCompare(b.fullName);
        return b.registrationDate.localeCompare(a.registrationDate);
      });
  }, [citizens, search, globalSearch, cityFilter, sortOrder]);

  const openAddModal = () => {
    setEditingCitizen(null);
    setFullName('');
    setCitizenIdInput('');
    setEmail('');
    setPhoneNumber('');
    setResidentialAddress('');
    setCity('');
    setRegistrationDate(formatTodayDate());
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (c: Citizen) => {
    setEditingCitizen(c);
    setFullName(c.fullName);
    setCitizenIdInput(c.citizenId);
    setEmail(c.email);
    setPhoneNumber(c.phoneNumber);
    setResidentialAddress(c.residentialAddress);
    setCity(c.city);
    setRegistrationDate(c.registrationDate);
    setFormError('');
    setFormModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !phoneNumber.trim() || !residentialAddress.trim() || !city.trim()) {
      setFormError('Please fill in all required citizen registration fields.');
      return;
    }
    if (!email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (editingCitizen) {
      updateCitizen(editingCitizen.citizenId, {
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        residentialAddress: residentialAddress.trim(),
        city: city.trim(),
        registrationDate,
      });
    } else {
      addCitizen({
        citizenId: citizenIdInput.trim() || undefined,
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        residentialAddress: residentialAddress.trim(),
        city: city.trim(),
        registrationDate,
      });
    }
    setFormModalOpen(false);
  };

  const viewingCitizen = viewingCitizenId
    ? citizens.find((c) => c.citizenId === viewingCitizenId) || null
    : null;

  if (viewingCitizen) {
    const citizenComplaints = complaints.filter(
      (cmp) => cmp.citizenId === viewingCitizen.citizenId
    );

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setViewingCitizenId(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#2563EB] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Citizens Directory</span>
        </button>

        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="font-mono text-xs font-semibold text-[#2563EB]">
                {viewingCitizen.citizenId}
              </span>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                {viewingCitizen.fullName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Registered on {viewingCitizen.registrationDate} · District: {viewingCitizen.city}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openEditModal(viewingCitizen)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white rounded-lg transition-colors self-start"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-5 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Email Address</p>
                <p className="font-medium text-slate-900 dark:text-white">{viewingCitizen.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Phone Number</p>
                <p className="font-mono font-medium text-slate-900 dark:text-white">
                  {viewingCitizen.phoneNumber}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Residential Address</p>
                <p className="font-medium text-slate-900 dark:text-white">
                  {viewingCitizen.residentialAddress}, {viewingCitizen.city}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Citizen Complaint History */}
        <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Complaint History ({citizenComplaints.length})
            </h3>
          </div>
          {citizenComplaints.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No complaints filed by {viewingCitizen.fullName}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Complaint ID</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {citizenComplaints.map((c) => (
                    <tr key={c.complaintId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono font-semibold text-[#142B4A] dark:text-blue-300">
                        {c.complaintId}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                        {c.title}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{c.category}</td>
                      <td className="py-3 px-4">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">{c.submissionDate}</td>
                      <td className="py-3 px-4">
                        <ComplaintStatusBadge status={c.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openComplaintDetails(c.complaintId)}
                          className="text-[#2563EB] font-medium hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Registered Citizens
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage municipal resident profiles, contact records, and complaint histories.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register Citizen</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Citizen ID, full name, or email..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by city"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            {cities.map((ct) => (
              <option key={ct} value={ct}>
                {ct === 'All' ? 'All Districts / Cities' : ct}
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'name')}
            aria-label="Sort citizens"
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          >
            <option value="newest">Sort: Newest Registered</option>
            <option value="name">Sort: Full Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Citizens Table */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Citizen ID</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Registration Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredCitizens.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No citizen records match your search criteria.
                  </td>
                </tr>
              ) : (
                filteredCitizens.map((c) => (
                  <tr
                    key={c.citizenId}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#142B4A] dark:text-blue-300 whitespace-nowrap">
                      {c.citizenId}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {c.fullName}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.phoneNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.email}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.city}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {c.registrationDate}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingCitizenId(c.citizenId)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                          title="View Citizen Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                          title="Edit Citizen"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                          title="Delete Citizen"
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

      {/* Add / Edit Citizen Modal */}
      <Modal
        open={formModalOpen}
        title={editingCitizen ? 'Edit Citizen Information' : 'Register New Citizen'}
        subtitle="Creates or updates a municipal citizen record (Person -> Citizen)."
        onClose={() => setFormModalOpen(false)}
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
                placeholder="e.g. Sarah Jenkins"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Citizen ID {editingCitizen ? '(Locked)' : '(Optional, auto-generated)'}
              </label>
              <input
                type="text"
                value={citizenIdInput}
                disabled={Boolean(editingCitizen)}
                onChange={(e) => setCitizenIdInput(e.target.value)}
                placeholder="Auto-generated e.g. CIT-1009"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="resident@metro.org"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Residential Address *
            </label>
            <input
              type="text"
              value={residentialAddress}
              onChange={(e) => setResidentialAddress(e.target.value)}
              placeholder="Street address, apartment or block"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                City / District *
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Northbridge"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Registration Date *
              </label>
              <input
                type="date"
                value={registrationDate}
                onChange={(e) => setRegistrationDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 rounded-lg"
            >
              {editingCitizen ? 'Save Changes' : 'Register Citizen'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Citizen Record"
        message={`Are you sure you want to permanently remove ${deleteTarget?.fullName} (${deleteTarget?.citizenId}) from the CivicFlow registry?`}
        confirmLabel="Delete Citizen"
        onConfirm={() => {
          if (deleteTarget) deleteCitizen(deleteTarget.citizenId);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
