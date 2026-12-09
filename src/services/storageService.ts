const STORAGE_KEYS = {
  CITIZENS: 'civicflow_citizens_v1',
  COMPLAINTS: 'civicflow_complaints_v1',
  DEPARTMENTS: 'civicflow_departments_v1',
  EMPLOYEES: 'civicflow_employees_v1',
  SERVICES: 'civicflow_services_v1',
  NOTIFICATIONS: 'civicflow_notifications_v1',
  ACTIVITIES: 'civicflow_activities_v1',
  SETTINGS: 'civicflow_settings_v1',
  AUTH_USER: 'civicflow_auth_user_v1',
  THEME: 'civicflow_theme_v1',
} as const;

export const storageService = {
  load<T>(key: keyof typeof STORAGE_KEYS, fallback: T): T {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS[key]);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  save<T>(key: keyof typeof STORAGE_KEYS, value: T): void {
    try {
      localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
    } catch {
      // Ignore storage quota exceptions gracefully
    }
  },

  remove(key: keyof typeof STORAGE_KEYS): void {
    try {
      localStorage.removeItem(STORAGE_KEYS[key]);
    } catch {
      // Ignore
    }
  },

  clearAllData(): void {
    Object.values(STORAGE_KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {
        // Ignore
      }
    });
  },
};

export function formatNowTimestamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function formatTodayDate(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
