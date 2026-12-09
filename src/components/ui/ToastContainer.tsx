import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useCivicFlow } from '../../context/CivicFlowContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useCivicFlow();

  if (toasts.length === 0) return null;

  const iconMap = {
    success: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />,
    info: <Info className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />,
    error: <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />,
  };

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-start gap-3 p-3.5 bg-white dark:bg-[#111C31] border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg"
        >
          <div className="mt-0.5">{iconMap[t.type]}</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-white">{t.title}</p>
            {t.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
