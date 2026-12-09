import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityLog,
  Citizen,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  Department,
  Employee,
  NavModule,
  Notification,
  PriorityLevel,
  ServiceCategory,
  ServiceRequest,
  ServiceStatus,
  SystemSettings,
  User,
} from '../types/models';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

const DEFAULT_SETTINGS: SystemSettings = {
  municipalityName: 'CivicFlow Metropolitan Authority',
  portalTagline: 'Smarter Cities. Better Services. Stronger Communities.',
  autoAssignByCategory: true,
  emailAlerts: true,
  escalationAlerts: true,
  dailyDigest: false,
  compactTables: false,
  defaultPriority: 'Medium',
};

interface CivicFlowContextValue {
  // Auth & Navigation
  currentUser: User | null;
  authToken: string | null;
  needsAdminSetup: boolean;
  authLoading: boolean;
  setupAdmin: (data: { name: string; email: string; password: string; phone?: string; office?: string }) => Promise<void>;
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  registerCitizenAccount: (data: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber: string;
    residentialAddress: string;
    city: string;
  }) => Promise<void>;
  createDepartmentManager: (data: {
    name: string;
    email: string;
    password: string;
    departmentId: string;
    phone?: string;
  }) => Promise<void>;
  managers: User[];
  logout: () => void;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  activeModule: NavModule;
  setActiveModule: (module: NavModule) => void;
  selectedComplaintId: string | null;
  openComplaintDetails: (complaintId: string) => void;
  globalSearch: string;
  setGlobalSearch: (term: string) => void;

  // Theme (UI preference)
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Entities (Server-authoritative)
  citizens: Citizen[];
  complaints: Complaint[];
  departments: Department[];
  employees: Employee[];
  serviceRequests: ServiceRequest[];
  notifications: Notification[];
  activities: ActivityLog[];
  settings: SystemSettings;

  // CitizenManager CRUD
  addCitizen: (data: Omit<Citizen, 'id' | 'citizenId'> & { citizenId?: string }) => Promise<Citizen | null>;
  updateCitizen: (citizenId: string, updates: Partial<Citizen>) => Promise<void>;
  deleteCitizen: (citizenId: string) => Promise<void>;

  // ComplaintManager CRUD & Workflow
  registerComplaint: (data: {
    citizenId: string;
    citizenName: string;
    title: string;
    description: string;
    category: ComplaintCategory;
    location: string;
    priority: PriorityLevel;
    submissionDate: string;
  }) => Promise<Complaint | null>;
  assignComplaint: (
    complaintId: string,
    departmentId: string,
    employeeId?: string,
    remarks?: string
  ) => Promise<void>;
  updateComplaintStatus: (
    complaintId: string,
    status: ComplaintStatus,
    remarks?: string,
    resolutionDetails?: string
  ) => Promise<void>;
  deleteComplaint: (complaintId: string) => Promise<void>;

  // DepartmentManager CRUD
  addDepartment: (data: Omit<Department, 'departmentId'> & { departmentId?: string }) => Promise<Department | null>;
  updateDepartment: (departmentId: string, updates: Partial<Department>) => Promise<void>;
  deleteDepartment: (departmentId: string) => Promise<void>;

  // StaffManager CRUD
  addEmployee: (
    data: Omit<Employee, 'id' | 'employeeId' | 'assignedTasksCount' | 'resolvedTasksCount' | 'workHistory'> & {
      employeeId?: string;
    }
  ) => Promise<Employee | null>;
  updateEmployee: (employeeId: string, updates: Partial<Employee>) => Promise<void>;
  deleteEmployee: (employeeId: string) => Promise<void>;
  assignTaskToEmployee: (employeeId: string, taskDescription: string) => Promise<void>;

  // ServiceManager CRUD
  createServiceRequest: (data: {
    citizenId: string;
    citizenName: string;
    serviceCategory: ServiceCategory;
    title: string;
    description: string;
    location: string;
    departmentId?: string;
    notes?: string;
  }) => Promise<ServiceRequest | null>;
  updateServiceRequest: (
    requestId: string,
    updates: {
      status?: ServiceStatus;
      departmentId?: string;
      scheduledDate?: string;
      notes?: string;
    }
  ) => Promise<void>;
  deleteServiceRequest: (requestId: string) => Promise<void>;

  // Notifications & Settings
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  updateSettings: (updates: Partial<SystemSettings>) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const CivicFlowContext = createContext<CivicFlowContextValue | undefined>(undefined);

export const CivicFlowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('civicflow_theme_v1');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  // Session token kept strictly in JS memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [activeModule, setActiveModule] = useState<NavModule>('overview');
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');

  const [citizens, setCitizens] = useState<Citizen[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [managers, setManagers] = useState<User[]>([]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const sseRef = useRef<EventSource | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('civicflow_theme_v1', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `TST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const apiFetch = useCallback(
    async <T,>(url: string, options: RequestInit = {}, tokenOverride?: string): Promise<T> => {
      const token = tokenOverride ?? authToken;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...((options.headers as Record<string, string>) || {}),
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [authToken]
  );

  // Check initial auth setup status on mount
  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d: { needsAdminSetup?: boolean }) => {
        setNeedsAdminSetup(Boolean(d.needsAdminSetup));
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
  }, []);

  const hydrateState = useCallback(
    async (tokenOverride?: string) => {
      const data = await apiFetch<{
        citizens: Citizen[];
        complaints: Complaint[];
        departments: Department[];
        employees: Employee[];
        serviceRequests: ServiceRequest[];
        notifications: Notification[];
        activities: ActivityLog[];
        settings: SystemSettings;
        managers: User[];
      }>('/api/state', {}, tokenOverride);

      setCitizens(data.citizens);
      setComplaints(data.complaints);
      setDepartments(data.departments);
      setEmployees(data.employees);
      setServiceRequests(data.serviceRequests);
      setNotifications(data.notifications);
      setActivities(data.activities);
      setSettings(data.settings);
      setManagers(data.managers || []);
    },
    [apiFetch]
  );

  // Real-time Server-Sent Events (SSE) subscription
  useEffect(() => {
    if (!authToken) {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      return;
    }

    const es = new EventSource(`/api/events?token=${encodeURIComponent(authToken)}`);
    sseRef.current = es;

    const pushNotifAndAct = (payload: { notification?: Notification; activity?: ActivityLog }) => {
      if (payload.notification) {
        const n = payload.notification;
        setNotifications((prev) => (prev.some((x) => x.id === n.id) ? prev : [n, ...prev]));
      }
      if (payload.activity) {
        const a = payload.activity;
        setActivities((prev) => (prev.some((x) => x.id === a.id) ? prev : [a, ...prev.slice(0, 49)]));
      }
    };

    es.addEventListener('connected', () => {
      // Resync state on reconnect to recover missed events
      void hydrateState(authToken).catch(() => {});
    });

    es.addEventListener('citizen:created', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const cit: Citizen = payload.citizen;
      setCitizens((prev) =>
        prev.some((c) => c.citizenId === cit.citizenId) ? prev : [cit, ...prev]
      );
      pushNotifAndAct(payload);
    });

    es.addEventListener('citizen:updated', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const cit: Citizen = payload.citizen;
      setCitizens((prev) => prev.map((c) => (c.citizenId === cit.citizenId ? cit : c)));
      pushNotifAndAct(payload);
    });

    es.addEventListener('citizen:deleted', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      setCitizens((prev) => prev.filter((c) => c.citizenId !== payload.citizenId));
      pushNotifAndAct(payload);
    });

    es.addEventListener('complaint:created', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const cmp: Complaint = payload;
      setComplaints((prev) =>
        prev.some((c) => c.complaintId === cmp.complaintId) ? prev : [cmp, ...prev]
      );
      pushNotifAndAct(payload);
    });

    es.addEventListener('complaint:updated', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const cmp: Complaint = payload;
      setComplaints((prev) => {
        const exists = prev.some((c) => c.complaintId === cmp.complaintId);
        return exists
          ? prev.map((c) => (c.complaintId === cmp.complaintId ? cmp : c))
          : [cmp, ...prev];
      });
      pushNotifAndAct(payload);
    });

    es.addEventListener('complaint:deleted', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      setComplaints((prev) => prev.filter((c) => c.complaintId !== payload.complaintId));
      pushNotifAndAct(payload);
    });

    es.addEventListener('department:created', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const dept: Department = payload.department;
      setDepartments((prev) =>
        prev.some((d) => d.departmentId === dept.departmentId) ? prev : [...prev, dept]
      );
      pushNotifAndAct(payload);
    });

    es.addEventListener('department:updated', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const dept: Department = payload.department;
      setDepartments((prev) =>
        prev.map((d) => (d.departmentId === dept.departmentId ? dept : d))
      );
      pushNotifAndAct(payload);
    });

    es.addEventListener('department:deleted', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      setDepartments((prev) => prev.filter((d) => d.departmentId !== payload.departmentId));
      pushNotifAndAct(payload);
    });

    es.addEventListener('employee:created', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const emp: Employee = payload;
      setEmployees((prev) =>
        prev.some((e) => e.employeeId === emp.employeeId) ? prev : [emp, ...prev]
      );
      pushNotifAndAct(payload);
    });

    es.addEventListener('employee:updated', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const emp: Employee = payload;
      setEmployees((prev) =>
        prev.map((e) => (e.employeeId === emp.employeeId ? emp : e))
      );
      pushNotifAndAct(payload);
    });

    es.addEventListener('employee:deleted', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      setEmployees((prev) => prev.filter((e) => e.employeeId !== payload.employeeId));
      pushNotifAndAct(payload);
    });

    es.addEventListener('service:created', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const srv: ServiceRequest = payload;
      setServiceRequests((prev) =>
        prev.some((s) => s.requestId === srv.requestId) ? prev : [srv, ...prev]
      );
      pushNotifAndAct(payload);
    });

    es.addEventListener('service:updated', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      const srv: ServiceRequest = payload;
      setServiceRequests((prev) =>
        prev.map((s) => (s.requestId === srv.requestId ? srv : s))
      );
      pushNotifAndAct(payload);
    });

    es.addEventListener('service:deleted', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      setServiceRequests((prev) => prev.filter((s) => s.requestId !== payload.requestId));
      pushNotifAndAct(payload);
    });

    es.addEventListener('notification:updated', () => {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    });

    es.addEventListener('settings:updated', (ev) => {
      const { payload } = JSON.parse((ev as MessageEvent).data);
      setSettings(payload);
    });

    return () => {
      es.close();
      sseRef.current = null;
    };
  }, [authToken, hydrateState]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const setupAdmin = async (data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    office?: string;
  }) => {
    const res = await apiFetch<{ user: User; token: string }>('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setNeedsAdminSetup(false);
    setAuthToken(res.token);
    setCurrentUser(res.user);
    setActiveModule('overview');
    await hydrateState(res.token);
    pushToast({
      type: 'success',
      title: 'Administrator account created',
      description: `Signed in as ${res.user.name}.`,
    });
  };

  const loginWithCredentials = async (email: string, password: string) => {
    const res = await apiFetch<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.token);
    setCurrentUser(res.user);
    setActiveModule('overview');
    setGlobalSearch('');
    await hydrateState(res.token);
    pushToast({
      type: 'success',
      title: `Welcome, ${res.user.name}`,
      description: `Signed in to ${res.user.role} portal.`,
    });
  };

  const registerCitizenAccount = async (data: {
    fullName: string;
    email: string;
    password: string;
    phoneNumber: string;
    residentialAddress: string;
    city: string;
  }) => {
    const res = await apiFetch<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setAuthToken(res.token);
    setCurrentUser(res.user);
    setActiveModule('overview');
    await hydrateState(res.token);
    pushToast({
      type: 'success',
      title: 'Citizen account registered',
      description: `Assigned Citizen ID ${res.user.citizenId}.`,
    });
  };

  const createDepartmentManager = async (data: {
    name: string;
    email: string;
    password: string;
    departmentId: string;
    phone?: string;
  }) => {
    const res = await apiFetch<{ user: User }>('/api/auth/create-manager', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setManagers((prev) => [...prev, res.user]);
    pushToast({
      type: 'success',
      title: 'Manager account created',
      description: `${res.user.name} assigned to ${res.user.departmentName}.`,
    });
  };

  const logout = () => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    setAuthToken(null);
    setCurrentUser(null);
    setCitizens([]);
    setComplaints([]);
    setEmployees([]);
    setServiceRequests([]);
    setNotifications([]);
    setActivities([]);
    setManagers([]);
    setActiveModule('overview');
    setSelectedComplaintId(null);
  };

  const updateProfile = async (updates: Partial<User>) => {
    try {
      const res = await apiFetch<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setCurrentUser(res.user);
      pushToast({ type: 'success', title: 'Profile updated', description: 'Changes saved on server.' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Profile update failed', description: (err as Error).message });
    }
  };

  const openComplaintDetails = (complaintId: string) => {
    setSelectedComplaintId(complaintId);
    setActiveModule('complaint-details');
  };

  // CitizenManager
  const addCitizen = async (
    data: Omit<Citizen, 'id' | 'citizenId'> & { citizenId?: string }
  ): Promise<Citizen | null> => {
    try {
      const res = await apiFetch<{ citizen: Citizen }>('/api/citizens', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setCitizens((prev) =>
        prev.some((c) => c.citizenId === res.citizen.citizenId) ? prev : [res.citizen, ...prev]
      );
      pushToast({
        type: 'success',
        title: 'Citizen registered',
        description: `${res.citizen.fullName} (${res.citizen.citizenId}) saved.`,
      });
      return res.citizen;
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to add citizen', description: (err as Error).message });
      return null;
    }
  };

  const updateCitizen = async (citizenId: string, updates: Partial<Citizen>) => {
    try {
      const res = await apiFetch<{ citizen: Citizen }>(
        `/api/citizens/${encodeURIComponent(citizenId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(updates),
        }
      );
      setCitizens((prev) =>
        prev.map((c) => (c.citizenId === citizenId ? res.citizen : c))
      );
      pushToast({ type: 'success', title: 'Citizen record updated' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', description: (err as Error).message });
    }
  };

  const deleteCitizen = async (citizenId: string) => {
    try {
      await apiFetch(`/api/citizens/${encodeURIComponent(citizenId)}`, { method: 'DELETE' });
      setCitizens((prev) => prev.filter((c) => c.citizenId !== citizenId));
      pushToast({ type: 'info', title: 'Citizen record deleted' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: (err as Error).message });
    }
  };

  // ComplaintManager
  const registerComplaint = async (data: {
    citizenId: string;
    citizenName: string;
    title: string;
    description: string;
    category: ComplaintCategory;
    location: string;
    priority: PriorityLevel;
    submissionDate: string;
  }): Promise<Complaint | null> => {
    try {
      const res = await apiFetch<{ complaint: Complaint }>('/api/complaints', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setComplaints((prev) =>
        prev.some((c) => c.complaintId === res.complaint.complaintId)
          ? prev
          : [res.complaint, ...prev]
      );
      pushToast({
        type: 'success',
        title: `Complaint ${res.complaint.complaintId} registered`,
        description: 'Synced in real time with municipal operations.',
      });
      return res.complaint;
    } catch (err) {
      pushToast({ type: 'error', title: 'Submission failed', description: (err as Error).message });
      return null;
    }
  };

  const assignComplaint = async (
    complaintId: string,
    departmentId: string,
    employeeId?: string,
    remarks?: string
  ) => {
    try {
      const res = await apiFetch<{ complaint: Complaint }>(
        `/api/complaints/${encodeURIComponent(complaintId)}/assign`,
        {
          method: 'POST',
          body: JSON.stringify({ departmentId, employeeId: employeeId || '', remarks: remarks || '' }),
        }
      );
      setComplaints((prev) =>
        prev.map((c) => (c.complaintId === complaintId ? res.complaint : c))
      );
      pushToast({
        type: 'success',
        title: 'Department assigned',
        description: `${complaintId} routed to ${res.complaint.departmentName}.`,
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Assignment failed', description: (err as Error).message });
    }
  };

  const updateComplaintStatus = async (
    complaintId: string,
    status: ComplaintStatus,
    remarks?: string,
    resolutionDetails?: string
  ) => {
    try {
      const res = await apiFetch<{ complaint: Complaint }>(
        `/api/complaints/${encodeURIComponent(complaintId)}/status`,
        {
          method: 'POST',
          body: JSON.stringify({
            status,
            remarks: remarks || '',
            resolutionDetails: resolutionDetails || '',
          }),
        }
      );
      setComplaints((prev) =>
        prev.map((c) => (c.complaintId === complaintId ? res.complaint : c))
      );
      pushToast({
        type: status === 'Resolved' ? 'success' : 'info',
        title: `Complaint ${status}`,
        description: `${complaintId} timeline updated.`,
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Status update failed', description: (err as Error).message });
    }
  };

  const deleteComplaint = async (complaintId: string) => {
    try {
      await apiFetch(`/api/complaints/${encodeURIComponent(complaintId)}`, { method: 'DELETE' });
      setComplaints((prev) => prev.filter((c) => c.complaintId !== complaintId));
      if (selectedComplaintId === complaintId) {
        setSelectedComplaintId(null);
        setActiveModule('complaints');
      }
      pushToast({ type: 'info', title: `Complaint ${complaintId} deleted` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: (err as Error).message });
    }
  };

  // DepartmentManager
  const addDepartment = async (
    data: Omit<Department, 'departmentId'> & { departmentId?: string }
  ): Promise<Department | null> => {
    try {
      const res = await apiFetch<{ department: Department }>('/api/departments', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setDepartments((prev) =>
        prev.some((d) => d.departmentId === res.department.departmentId)
          ? prev
          : [...prev, res.department]
      );
      pushToast({ type: 'success', title: 'Department added', description: res.department.departmentName });
      return res.department;
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to add department', description: (err as Error).message });
      return null;
    }
  };

  const updateDepartment = async (departmentId: string, updates: Partial<Department>) => {
    try {
      const res = await apiFetch<{ department: Department }>(
        `/api/departments/${encodeURIComponent(departmentId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(updates),
        }
      );
      setDepartments((prev) =>
        prev.map((d) => (d.departmentId === departmentId ? res.department : d))
      );
      pushToast({ type: 'success', title: 'Department updated' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', description: (err as Error).message });
    }
  };

  const deleteDepartment = async (departmentId: string) => {
    try {
      await apiFetch(`/api/departments/${encodeURIComponent(departmentId)}`, { method: 'DELETE' });
      setDepartments((prev) => prev.filter((d) => d.departmentId !== departmentId));
      pushToast({ type: 'info', title: 'Department deleted' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: (err as Error).message });
    }
  };

  // StaffManager
  const addEmployee = async (
    data: Omit<Employee, 'id' | 'employeeId' | 'assignedTasksCount' | 'resolvedTasksCount' | 'workHistory'> & {
      employeeId?: string;
    }
  ): Promise<Employee | null> => {
    try {
      const res = await apiFetch<{ employee: Employee }>('/api/employees', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setEmployees((prev) =>
        prev.some((e) => e.employeeId === res.employee.employeeId) ? prev : [res.employee, ...prev]
      );
      pushToast({ type: 'success', title: 'Employee registered', description: res.employee.fullName });
      return res.employee;
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to add employee', description: (err as Error).message });
      return null;
    }
  };

  const updateEmployee = async (employeeId: string, updates: Partial<Employee>) => {
    try {
      const res = await apiFetch<{ employee: Employee }>(
        `/api/employees/${encodeURIComponent(employeeId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(updates),
        }
      );
      setEmployees((prev) =>
        prev.map((e) => (e.employeeId === employeeId ? res.employee : e))
      );
      pushToast({ type: 'success', title: 'Employee record updated' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', description: (err as Error).message });
    }
  };

  const deleteEmployee = async (employeeId: string) => {
    try {
      await apiFetch(`/api/employees/${encodeURIComponent(employeeId)}`, { method: 'DELETE' });
      setEmployees((prev) => prev.filter((e) => e.employeeId !== employeeId));
      pushToast({ type: 'info', title: 'Employee removed' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: (err as Error).message });
    }
  };

  const assignTaskToEmployee = async (employeeId: string, taskDescription: string) => {
    try {
      const res = await apiFetch<{ employee: Employee }>(
        `/api/employees/${encodeURIComponent(employeeId)}/assign-task`,
        {
          method: 'POST',
          body: JSON.stringify({ taskDescription }),
        }
      );
      setEmployees((prev) =>
        prev.map((e) => (e.employeeId === employeeId ? res.employee : e))
      );
      pushToast({ type: 'success', title: 'Responsibility assigned' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Task assignment failed', description: (err as Error).message });
    }
  };

  // ServiceManager
  const createServiceRequest = async (data: {
    citizenId: string;
    citizenName: string;
    serviceCategory: ServiceCategory;
    title: string;
    description: string;
    location: string;
    departmentId?: string;
    notes?: string;
  }): Promise<ServiceRequest | null> => {
    try {
      const res = await apiFetch<{ service: ServiceRequest }>('/api/services', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setServiceRequests((prev) =>
        prev.some((s) => s.requestId === res.service.requestId) ? prev : [res.service, ...prev]
      );
      pushToast({ type: 'success', title: `Service request ${res.service.requestId} created` });
      return res.service;
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to create request', description: (err as Error).message });
      return null;
    }
  };

  const updateServiceRequest = async (
    requestId: string,
    updates: {
      status?: ServiceStatus;
      departmentId?: string;
      scheduledDate?: string;
      notes?: string;
    }
  ) => {
    try {
      const res = await apiFetch<{ service: ServiceRequest }>(
        `/api/services/${encodeURIComponent(requestId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(updates),
        }
      );
      setServiceRequests((prev) =>
        prev.map((s) => (s.requestId === requestId ? res.service : s))
      );
      pushToast({ type: 'success', title: `Service ${requestId} updated` });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', description: (err as Error).message });
    }
  };

  const deleteServiceRequest = async (requestId: string) => {
    try {
      await apiFetch(`/api/services/${encodeURIComponent(requestId)}`, { method: 'DELETE' });
      setServiceRequests((prev) => prev.filter((s) => s.requestId !== requestId));
      pushToast({ type: 'info', title: 'Service request removed' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', description: (err as Error).message });
    }
  };

  // Notifications & Settings
  const markNotificationRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }).catch(
      () => {}
    );
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await apiFetch('/api/notifications/read-all', { method: 'POST' }).catch(() => {});
    pushToast({ type: 'info', title: 'All notifications marked as read' });
  };

  const deleteNotification = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    await apiFetch(`/api/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(
      () => {}
    );
  };

  const updateSettings = async (updates: Partial<SystemSettings>) => {
    try {
      const res = await apiFetch<{ settings: SystemSettings }>('/api/settings', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setSettings(res.settings);
      pushToast({ type: 'success', title: 'System settings saved' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Settings update failed', description: (err as Error).message });
    }
  };

  return (
    <CivicFlowContext.Provider
      value={{
        currentUser,
        authToken,
        needsAdminSetup,
        authLoading,
        setupAdmin,
        loginWithCredentials,
        registerCitizenAccount,
        createDepartmentManager,
        managers,
        logout,
        updateProfile,
        activeModule,
        setActiveModule,
        selectedComplaintId,
        openComplaintDetails,
        globalSearch,
        setGlobalSearch,
        theme,
        toggleTheme,
        citizens,
        complaints,
        departments,
        employees,
        serviceRequests,
        notifications,
        activities,
        settings,
        addCitizen,
        updateCitizen,
        deleteCitizen,
        registerComplaint,
        assignComplaint,
        updateComplaintStatus,
        deleteComplaint,
        addDepartment,
        updateDepartment,
        deleteDepartment,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        assignTaskToEmployee,
        createServiceRequest,
        updateServiceRequest,
        deleteServiceRequest,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        updateSettings,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </CivicFlowContext.Provider>
  );
};

export function useCivicFlow(): CivicFlowContextValue {
  const ctx = useContext(CivicFlowContext);
  if (!ctx) {
    throw new Error('useCivicFlow must be used inside CivicFlowProvider');
  }
  return ctx;
}
