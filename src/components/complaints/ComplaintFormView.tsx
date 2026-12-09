import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, FilePlus2 } from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { COMPLAINT_CATEGORIES } from '../../data/constants';
import { formatTodayDate } from '../../services/storageService';
import { ComplaintCategory, PriorityLevel } from '../../types/models';

export const ComplaintFormView: React.FC = () => {
  const {
    currentUser,
    citizens,
    settings,
    registerComplaint,
    setActiveModule,
    openComplaintDetails,
  } = useCivicFlow();

  const isCitizen = currentUser?.role === 'Citizen';

  const [selectedCitizenId, setSelectedCitizenId] = useState(
    isCitizen ? currentUser?.citizenId || '' : citizens[0]?.citizenId || ''
  );
  const [citizenName, setCitizenName] = useState(
    isCitizen ? currentUser?.name || '' : citizens[0]?.fullName || ''
  );
  const [citizenId, setCitizenId] = useState(
    isCitizen ? currentUser?.citizenId || '' : citizens[0]?.citizenId || ''
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('Road Maintenance');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>(settings.defaultPriority || 'Medium');
  const [submissionDate, setSubmissionDate] = useState(formatTodayDate());
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const handleCitizenSelect = (cid: string) => {
    setSelectedCitizenId(cid);
    const match = citizens.find((c) => c.citizenId === cid);
    if (match) {
      setCitizenName(match.fullName);
      setCitizenId(match.citizenId);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!citizenName.trim() || !citizenId.trim() || !title.trim() || !description.trim() || !location.trim()) {
      setError('Please complete all required complaint details before submitting.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const created = await registerComplaint({
        citizenId: citizenId.trim(),
        citizenName: citizenName.trim(),
        title: title.trim(),
        description: description.trim(),
        category,
        location: location.trim(),
        priority,
        submissionDate,
      });
      if (created) {
        setCreatedId(created.complaintId);
        setTitle('');
        setDescription('');
        setLocation('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveModule('complaints')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#2563EB]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Complaints</span>
        </button>
      </div>

      {createdId && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Complaint Registered — Tracking ID{' '}
                <span className="font-mono">{createdId}</span>
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                Record saved to server and queued for departmental review.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openComplaintDetails(createdId)}
            className="px-3.5 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg whitespace-nowrap"
          >
            Inspect Complaint
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <FilePlus2 className="w-5 h-5 text-[#2563EB]" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Register New Civic Complaint
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            A unique municipal tracking ID (CMP-2026-xxxx) is generated automatically on submission.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {!isCitizen && citizens.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Quick-Fill from Registered Citizens
              </label>
              <select
                value={selectedCitizenId}
                onChange={(e) => handleCitizenSelect(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {citizens.map((c) => (
                  <option key={c.citizenId} value={c.citizenId}>
                    {c.citizenId} — {c.fullName} ({c.city})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Citizen Name *
              </label>
              <input
                type="text"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                readOnly={isCitizen}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white read-only:opacity-80"
                placeholder="Full name"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Citizen ID *
              </label>
              <input
                type="text"
                value={citizenId}
                onChange={(e) => setCitizenId(e.target.value)}
                readOnly={isCitizen}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white read-only:opacity-80"
                placeholder="CIT-1001"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Complaint Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Concise summary of the civic issue"
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Complaint Description *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe exact conditions, safety impact, and visible damage..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Complaint Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Priority Level *
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Location / Street Intersection *
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Elm Street & 4th Ave, Northbridge"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Submission Date *
              </label>
              <input
                type="date"
                value={submissionDate}
                onChange={(e) => setSubmissionDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveModule('complaints')}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
