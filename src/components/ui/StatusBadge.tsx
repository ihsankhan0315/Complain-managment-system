import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  ComplaintStatus,
  EmploymentStatus,
  PriorityLevel,
  ServiceStatus,
} from '../../types/models';

export const ComplaintStatusBadge: React.FC<{ status: ComplaintStatus }> = ({ status }) => {
  const styles: Record<ComplaintStatus, { cls: string; Icon: React.ElementType }> = {
    Pending: {
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
      Icon: Clock,
    },
    Assigned: {
      cls: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
      Icon: UserCheck,
    },
    'In Progress': {
      cls: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/70',
      Icon: Wrench,
    },
    Resolved: {
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
      Icon: CheckCircle2,
    },
    Rejected: {
      cls: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
      Icon: XCircle,
    },
  };

  const { cls, Icon } = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cls}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: PriorityLevel }> = ({ priority }) => {
  const styles: Record<PriorityLevel, { cls: string; Icon: React.ElementType }> = {
    Low: {
      cls: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      Icon: AlertCircle,
    },
    Medium: {
      cls: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
      Icon: AlertCircle,
    },
    High: {
      cls: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/70',
      Icon: AlertTriangle,
    },
    Critical: {
      cls: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/70',
      Icon: ShieldAlert,
    },
  };

  const { cls, Icon } = styles[priority];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cls}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{priority}</span>
    </span>
  );
};

export const ServiceStatusBadge: React.FC<{ status: ServiceStatus }> = ({ status }) => {
  const styles: Record<ServiceStatus, string> = {
    Requested:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    Scheduled:
      'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
    'In Progress':
      'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/70',
    Completed:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    Cancelled:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${styles[status]}`}
    >
      {status}
    </span>
  );
};

export const EmploymentStatusBadge: React.FC<{ status: EmploymentStatus }> = ({ status }) => {
  const styles: Record<EmploymentStatus, string> = {
    Active:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    'On Leave':
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    Inactive:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${styles[status]}`}
    >
      {status}
    </span>
  );
};
