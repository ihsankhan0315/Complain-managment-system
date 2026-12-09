import React, { useState } from 'react';
import {
  Bell,
  Building2,
  CheckCheck,
  CheckCircle2,
  FilePlus2,
  RefreshCw,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';
import { NotificationType } from '../../types/models';

export const NotificationsModule: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    setActiveModule,
    openComplaintDetails,
  } = useCivicFlow();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const iconForType = (type: NotificationType) => {
    switch (type) {
      case 'complaint_registered':
        return <FilePlus2 className="w-4 h-4 text-[#2563EB]" />;
      case 'complaint_assigned':
        return <Building2 className="w-4 h-4 text-indigo-600" />;
      case 'status_updated':
        return <RefreshCw className="w-4 h-4 text-amber-600" />;
      case 'complaint_resolved':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'employee_registered':
        return <UserPlus className="w-4 h-4 text-sky-600" />;
      case 'service_created':
        return <Wrench className="w-4 h-4 text-slate-600 dark:text-slate-300" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Notification Center
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {unreadCount} unread operational alerts across complaints, staffing, and services
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                filter === 'all'
                  ? 'bg-[#142B4A] text-white dark:bg-[#2563EB]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                filter === 'unread'
                  ? 'bg-[#142B4A] text-white dark:bg-[#2563EB]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2563EB] bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {visible.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No notifications to display
            </p>
          </div>
        ) : (
          visible.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
                !n.read ? 'bg-blue-50/45 dark:bg-blue-950/20' : ''
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                  {iconForType(n.type)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {n.title}
                    </p>
                    {!n.read && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#2563EB] text-white">
                        Unread
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-slate-400">
                    <span className="font-mono tabular-nums">{n.timestamp}</span>
                    {n.referenceId && n.referenceId.startsWith('CMP-') && (
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          openComplaintDetails(n.referenceId!);
                        }}
                        className="font-medium text-[#2563EB] hover:underline"
                      >
                        Open {n.referenceId}
                      </button>
                    )}
                    {n.targetModule && (!n.referenceId || !n.referenceId.startsWith('CMP-')) && (
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setActiveModule(n.targetModule!);
                        }}
                        className="font-medium text-[#2563EB] hover:underline"
                      >
                        Go to section
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="px-2.5 py-1 text-[11px] font-medium text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-md"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deleteNotification(n.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40"
                  title="Delete notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
