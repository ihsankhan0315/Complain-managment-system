import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Compass,
  Search,
  XCircle,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { Complaint } from '../../types/models';
import { ComplaintStatusBadge, PriorityBadge } from '../ui/StatusBadge';

export const TrackingPortal: React.FC = () => {
  const { complaints, globalSearch } = useCivicFlow();
  const initialId = globalSearch.toUpperCase().startsWith('CMP-')
    ? globalSearch
    : complaints[0]?.complaintId || '';
  const [query, setQuery] = useState(initialId);
  const [searchedId, setSearchedId] = useState(initialId);
  const [publicMatch, setPublicMatch] = useState<Complaint | null>(null);
  const [loadingLookup, setLoadingLookup] = useState(false);

  useEffect(() => {
    if (globalSearch.trim().toUpperCase().startsWith('CMP-')) {
      setQuery(globalSearch.trim());
      setSearchedId(globalSearch.trim());
    }
  }, [globalSearch]);

  const localMatched = searchedId
    ? complaints.find(
        (c) => c.complaintId.toLowerCase() === searchedId.toLowerCase()
      )
    : undefined;

  useEffect(() => {
    if (!searchedId || localMatched) {
      setPublicMatch(null);
      return;
    }
    let cancelled = false;
    setLoadingLookup(true);
    fetch(`/api/public/track/${encodeURIComponent(searchedId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Complaint | null) => {
        if (!cancelled) {
          setPublicMatch(data && data.complaintId ? data : null);
        }
      })
      .catch(() => {
        if (!cancelled) setPublicMatch(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingLookup(false);
      });
    return () => {
      cancelled = true;
    };
  }, [searchedId, localMatched]);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchedId(query.trim());
  };

  const matched = localMatched || publicMatch || undefined;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Tracking Search Header */}
      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex items-center gap-2.5 mb-2">
          <Compass className="w-5 h-5 text-[#2563EB]" />
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Public Complaint Tracking Portal
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          Enter a registered Complaint ID to inspect current municipal department status and
          step-by-step resolution progress.
        </p>

        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Complaint ID (e.g. CMP-2026-1041)"
              className="w-full pl-10 pr-4 py-2.5 text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <button
            type="submit"
            disabled={loadingLookup}
            className="px-6 py-2.5 text-xs font-semibold bg-[#142B4A] hover:bg-[#1D3B63] dark:bg-[#2563EB] dark:hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            {loadingLookup ? 'Checking...' : 'Track Complaint'}
          </button>
        </form>

        {/* Quick Recent IDs */}
        {complaints.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Recent IDs:</span>
            {complaints.slice(0, 5).map((c) => (
              <button
                key={c.complaintId}
                type="button"
                onClick={() => {
                  setQuery(c.complaintId);
                  setSearchedId(c.complaintId);
                }}
                className={`font-mono px-2.5 py-1 rounded-md border transition-colors ${
                  searchedId.toUpperCase() === c.complaintId
                    ? 'bg-[#142B4A] text-white border-[#142B4A] dark:bg-[#2563EB] dark:border-[#2563EB]'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#2563EB]'
                }`}
              >
                {c.complaintId}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Not Found State */}
      {searchedId && !matched && !loadingLookup && (
        <div className="bg-white dark:bg-[#111C31] border border-red-200 dark:border-red-900/60 rounded-xl p-8 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Complaint ID Not Found
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
            No complaint record matching{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {searchedId}
            </span>{' '}
            exists in the CivicFlow registry. Verify the ID format (e.g. CMP-2026-1041) and try
            again.
          </p>
        </div>
      )}

      {/* Matched Tracking Result */}
      {matched && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs font-bold text-[#2563EB]">
                  {matched.complaintId}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {matched.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={matched.priority} />
                <ComplaintStatusBadge status={matched.status} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-5 text-xs border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Submission Date</p>
                <p className="font-mono font-semibold text-slate-900 dark:text-white mt-1">
                  {matched.submissionDate}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Category</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">
                  {matched.category}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Assigned Department</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">
                  {matched.departmentName}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Current Status</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">
                  {matched.status}
                </p>
              </div>
            </div>

            <div className="pt-4 space-y-2 text-xs">
              <p className="text-slate-500 dark:text-slate-400 font-medium">Resolution Details</p>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                {matched.resolutionDetails ||
                  matched.remarks ||
                  'Complaint is actively progressing through municipal review and field resolution.'}
              </p>
            </div>
          </div>

          {/* Step-by-Step Timeline */}
          <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-5">
              Step-by-Step Tracking Timeline
            </h4>
            <ol className="relative space-y-6">
              {matched.timeline.map((step, idx) => {
                const isLast = idx === matched.timeline.length - 1;
                const isRejected = step.step === 'Complaint Rejected';
                return (
                  <li key={`${step.step}-${idx}`} className="relative flex gap-4">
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
                    <div className="flex-1">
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
                          <span className="font-mono tabular-nums text-xs text-slate-500">
                            {step.timestamp}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{step.note}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
