import { execFile, execFileSync } from 'child_process';
import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  createAccount,
  issueSessionToken,
  listPublicAccounts,
  needsAdminSetup,
  updateStoredAccount,
  verifyLogin,
  verifySessionToken,
} from './server/authStore.ts';
import {
  nowTimestamp,
  pushNotificationAndActivity,
  readMetadata,
  writeMetadata,
} from './server/metadataStore.ts';
import type {
  Citizen,
  Complaint,
  ComplaintStatus,
  ComplaintTimelineStep,
  Department,
  Employee,
  ServiceRequest,
  ServiceStatus,
  User,
  UserRole,
} from './src/types/models.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CPP_DIR = path.resolve(__dirname, 'cpp');
const CPP_BIN = path.resolve(CPP_DIR, 'civicflow_engine');
const CPP_SRC = path.resolve(CPP_DIR, 'src/main.cpp');
const CPP_INC = path.resolve(CPP_DIR, 'include');

function ensureCppBinary(): void {
  if (!fs.existsSync(CPP_BIN) && fs.existsSync(CPP_SRC)) {
    execFileSync(
      'g++',
      ['-std=c++17', '-O2', '-Wall', '-Wextra', `-I${CPP_INC}`, CPP_SRC, '-o', CPP_BIN],
      { cwd: __dirname }
    );
  }
}

function runCppCommand<T = unknown>(args: string[]): Promise<T> {
  return new Promise((resolve, reject) => {
    ensureCppBinary();
    execFile(CPP_BIN, ['--json', ...args], { cwd: __dirname }, (err, stdout, stderr) => {
      if (err) {
        try {
          const parsedErr = JSON.parse(stderr || '{}') as { error?: string };
          reject(new Error(parsedErr.error || stderr?.trim() || err.message));
        } catch {
          reject(new Error(stderr?.trim() || err.message));
        }
        return;
      }
      try {
        resolve(JSON.parse(stdout) as T);
      } catch {
        reject(new Error('Invalid JSON output from C++ engine'));
      }
    });
  });
}

function todayDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const CATEGORY_TO_DEPT: Record<string, string> = {
  'Road Maintenance': 'DEPT-01',
  'Road Repair': 'DEPT-01',
  'Water Supply': 'DEPT-02',
  Electricity: 'DEPT-03',
  'Electricity Maintenance': 'DEPT-03',
  Sanitation: 'DEPT-04',
  'Drainage Cleaning': 'DEPT-04',
  'Waste Management': 'DEPT-05',
  'Garbage Collection': 'DEPT-05',
  Streetlights: 'DEPT-06',
  'Streetlight Repair': 'DEPT-06',
  'Public Infrastructure': 'DEPT-07',
  'Public Infrastructure Maintenance': 'DEPT-07',
};

interface AuthedRequest extends Request {
  user?: User;
}

interface SseClient {
  id: string;
  user: User;
  res: Response;
}

const sseClients = new Set<SseClient>();

function canClientSeeEvent(user: User, event: string, payload: unknown): boolean {
  if (user.role === 'Administrator') return true;
  if (event === 'department:created' || event === 'department:updated' || event === 'department:deleted') {
    return true;
  }
  if (event === 'settings:updated' || event === 'data:reset') {
    return true;
  }
  if (user.role === 'Department Manager') {
    if (event.startsWith('complaint:')) {
      const cmp = payload as Partial<Complaint>;
      return !cmp.departmentId || cmp.departmentId === user.departmentId || event === 'complaint:deleted';
    }
    if (event.startsWith('employee:')) {
      const emp = payload as Partial<Employee>;
      return !emp.departmentId || emp.departmentId === user.departmentId || event === 'employee:deleted';
    }
    return event.startsWith('notification:');
  }
  if (user.role === 'Citizen') {
    if (event.startsWith('complaint:')) {
      const cmp = payload as Partial<Complaint>;
      return cmp.citizenId === user.citizenId || event === 'complaint:deleted';
    }
    if (event.startsWith('service:')) {
      const srv = payload as Partial<ServiceRequest>;
      return srv.citizenId === user.citizenId || event === 'service:deleted';
    }
    if (event.startsWith('citizen:')) {
      const cit = payload as Partial<Citizen>;
      return cit.citizenId === user.citizenId;
    }
    return false;
  }
  return false;
}

function broadcastEvent(event: string, payload: unknown): void {
  const data = JSON.stringify({ event, payload, ts: Date.now() });
  for (const client of sseClients) {
    if (canClientSeeEvent(client.user, event, payload)) {
      client.res.write(`event: ${event}\ndata: ${data}\n\n`);
    }
  }
}

function extractBearer(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  req.user = user;
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}

function buildDefaultTimeline(c: Complaint): ComplaintTimelineStep[] {
  return [
    {
      step: 'Complaint Submitted',
      timestamp: `${c.submissionDate} 09:00`,
      actor: c.citizenName,
      note: `Submitted under ${c.category} at ${c.location}.`,
      completed: true,
    },
    {
      step: 'Complaint Reviewed',
      timestamp: c.status !== 'Pending' ? nowTimestamp() : '',
      actor: c.status !== 'Pending' ? 'Operations Desk' : '',
      note: c.status !== 'Pending' ? 'Reviewed and validated.' : 'Pending administrative review.',
      completed: c.status !== 'Pending',
    },
    {
      step: 'Department Assigned',
      timestamp:
        c.status === 'Assigned' || c.status === 'In Progress' || c.status === 'Resolved'
          ? nowTimestamp()
          : '',
      actor: c.departmentName !== 'Unassigned' ? 'Operations Desk' : '',
      note:
        c.departmentName !== 'Unassigned'
          ? `Assigned to ${c.departmentName}.`
          : 'Awaiting department routing.',
      completed:
        c.status === 'Assigned' || c.status === 'In Progress' || c.status === 'Resolved',
    },
    {
      step: 'Work in Progress',
      timestamp: c.status === 'In Progress' || c.status === 'Resolved' ? nowTimestamp() : '',
      actor: c.assignedEmployeeName || '',
      note:
        c.status === 'In Progress' || c.status === 'Resolved'
          ? 'Field team dispatched.'
          : 'Awaiting field crew dispatch.',
      completed: c.status === 'In Progress' || c.status === 'Resolved',
    },
    {
      step: 'Complaint Resolved',
      timestamp: c.status === 'Resolved' ? nowTimestamp() : '',
      actor: c.assignedEmployeeName || '',
      note: c.resolutionDetails || 'Pending completion verification.',
      completed: c.status === 'Resolved',
    },
  ];
}

function hydrateComplaints(rawList: Complaint[], timelines: Record<string, ComplaintTimelineStep[]>): Complaint[] {
  return rawList.map((c) => ({
    ...c,
    timeline: timelines[c.complaintId] || buildDefaultTimeline(c),
  }));
}

function hydrateEmployees(rawList: Employee[], histories: Record<string, string[]>): Employee[] {
  return rawList.map((e) => ({
    ...e,
    workHistory: histories[e.employeeId] || [`Joined ${e.departmentName} as ${e.designation}`],
  }));
}

function hydrateServices(
  rawList: ServiceRequest[],
  histories: Record<string, ServiceRequest['history']>
): ServiceRequest[] {
  return rawList.map((s) => ({
    ...s,
    history: histories[s.requestId] || [
      {
        timestamp: `${s.requestDate} 09:00`,
        status: s.status,
        note: s.notes || 'Service request logged.',
        actor: s.citizenName,
      },
    ],
  }));
}

async function startServer() {
  ensureCppBinary();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  // ==================== AUTHENTICATION ROUTES ====================
  app.get('/api/auth/status', (_req, res) => {
    res.json({ needsAdminSetup: needsAdminSetup() });
  });

  app.post('/api/auth/setup-admin', (req, res) => {
    if (!needsAdminSetup()) {
      res.status(403).json({ error: 'Administrator account is already configured.' });
      return;
    }
    const { name, email, password, phone, office } = req.body ?? {};
    if (!name || !email || !password || String(password).length < 8) {
      res.status(400).json({
        error: 'Name, valid email, and password (minimum 8 characters) are required.',
      });
      return;
    }
    try {
      const user = createAccount({
        name: String(name),
        email: String(email),
        password: String(password),
        role: 'Administrator',
        title: 'Chief Municipal Operations Director',
        phone: String(phone || '+1 (555) 210-4400'),
        officeOrCity: String(office || 'City Hall Annex'),
      });
      const token = issueSessionToken(user);
      res.status(201).json({ user, token });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    const { fullName, email, password, phoneNumber, residentialAddress, city } = req.body ?? {};
    if (
      !fullName ||
      !email ||
      !String(email).includes('@') ||
      !password ||
      String(password).length < 8 ||
      !phoneNumber ||
      !residentialAddress ||
      !city
    ) {
      res.status(400).json({
        error:
          'All citizen registration fields and a password of at least 8 characters are required.',
      });
      return;
    }

    try {
      const createdCitizen = await runCppCommand<Citizen>([
        'add-citizen',
        '',
        String(fullName).trim(),
        String(email).trim().toLowerCase(),
        String(phoneNumber).trim(),
        String(residentialAddress).trim(),
        String(city).trim(),
        todayDate(),
      ]);

      const user = createAccount({
        name: createdCitizen.fullName,
        email: createdCitizen.email,
        password: String(password),
        role: 'Citizen',
        title: 'Verified Resident',
        phone: createdCitizen.phoneNumber,
        officeOrCity: createdCitizen.city,
        citizenId: createdCitizen.citizenId,
      });

      const { activity } = pushNotificationAndActivity({
        activityAction: 'Citizen Registered',
        activityDetail: `${createdCitizen.fullName} (${createdCitizen.citizenId}) created an account`,
        actor: createdCitizen.fullName,
      });

      broadcastEvent('citizen:created', { citizen: createdCitizen, activity });
      const token = issueSessionToken(user);
      res.status(201).json({ user, token });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = verifyLogin(String(email), String(password));
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = issueSessionToken(user);
    res.json({ user, token });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const updated = updateStoredAccount(req.user!.id, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: updated });
  });

  app.get('/api/auth/managers', requireAuth, requireRole('Administrator'), (_req, res) => {
    const managers = listPublicAccounts().filter((u) => u.role === 'Department Manager');
    res.json({ managers });
  });

  app.post('/api/auth/create-manager', requireAuth, requireRole('Administrator'), async (req, res) => {
    const { name, email, password, departmentId, phone, officeOrCity } = req.body ?? {};
    if (!name || !email || !password || String(password).length < 8 || !departmentId) {
      res.status(400).json({
        error: 'Name, email, department, and password (min 8 characters) are required.',
      });
      return;
    }
    try {
      const depts = await runCppCommand<Department[]>(['departments']);
      const dept = depts.find((d) => d.departmentId === departmentId);
      if (!dept) {
        res.status(404).json({ error: 'Selected department not found.' });
        return;
      }
      const user = createAccount({
        name: String(name),
        email: String(email),
        password: String(password),
        role: 'Department Manager',
        title: `Director — ${dept.departmentName}`,
        phone: String(phone || dept.contactNumber),
        officeOrCity: String(officeOrCity || dept.officeAddress),
        departmentId: dept.departmentId,
        departmentName: dept.departmentName,
      });
      res.status(201).json({ user });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ==================== PUBLIC COMPLAINT TRACKING (NON-PII) ====================
  app.get('/api/public/track/:complaintId', async (req, res) => {
    try {
      const rawComplaints = await runCppCommand<Complaint[]>(['complaints']);
      const target = rawComplaints.find(
        (c) => c.complaintId.toLowerCase() === req.params.complaintId.trim().toLowerCase()
      );
      if (!target) {
        res.status(404).json({ error: 'Complaint ID not found.' });
        return;
      }
      const meta = readMetadata();
      const timeline = meta.timelines[target.complaintId] || buildDefaultTimeline(target);
      res.json({
        complaintId: target.complaintId,
        title: target.title,
        category: target.category,
        departmentName: target.departmentName,
        priority: target.priority,
        submissionDate: target.submissionDate,
        status: target.status,
        resolutionDetails: target.resolutionDetails || target.remarks,
        timeline,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // ==================== REAL-TIME SSE STREAM ====================
  app.get('/api/events', (req, res) => {
    const token = typeof req.query.token === 'string' ? req.query.token : extractBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication token required.' });
      return;
    }
    const user = verifySessionToken(token);
    if (!user) {
      res.status(401).json({ error: 'Invalid session token.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const client: SseClient = {
      id: `${user.id}-${Date.now()}`,
      user,
      res,
    };
    sseClients.add(client);
    res.write(`event: connected\ndata: ${JSON.stringify({ userId: user.id, role: user.role })}\n\n`);

    const keepAlive = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(client);
    });
  });

  // ==================== FULL HYDRATED STATE ====================
  app.get('/api/state', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const user = req.user!;
      const [rawCitizens, rawComplaints, departments, rawEmployees, rawServices] = await Promise.all([
        runCppCommand<Citizen[]>(['citizens']),
        runCppCommand<Complaint[]>(['complaints']),
        runCppCommand<Department[]>(['departments']),
        runCppCommand<Employee[]>(['staff']),
        runCppCommand<ServiceRequest[]>(['services']),
      ]);

      const meta = readMetadata();
      const complaints = hydrateComplaints(rawComplaints, meta.timelines);
      const employees = hydrateEmployees(rawEmployees, meta.employeeHistories);
      const serviceRequests = hydrateServices(rawServices, meta.serviceHistories);

      if (user.role === 'Citizen') {
        const myCitizens = rawCitizens.filter((c) => c.citizenId === user.citizenId);
        const myComplaints = complaints.filter((c) => c.citizenId === user.citizenId);
        const myServices = serviceRequests.filter((s) => s.citizenId === user.citizenId);
        const myRefIds = new Set([
          ...myComplaints.map((c) => c.complaintId),
          ...myServices.map((s) => s.requestId),
        ]);
        res.json({
          citizens: myCitizens,
          complaints: myComplaints,
          departments,
          employees: [],
          serviceRequests: myServices,
          notifications: meta.notifications.filter(
            (n) => n.referenceId && myRefIds.has(n.referenceId)
          ),
          activities: [],
          settings: meta.settings,
          managers: [],
        });
        return;
      }

      if (user.role === 'Department Manager') {
        const deptComplaints = complaints.filter((c) => c.departmentId === user.departmentId);
        const deptEmployees = employees.filter((e) => e.departmentId === user.departmentId);
        res.json({
          citizens: [],
          complaints: deptComplaints,
          departments,
          employees: deptEmployees,
          serviceRequests: [],
          notifications: meta.notifications,
          activities: meta.activities,
          settings: meta.settings,
          managers: [],
        });
        return;
      }

      const managers = listPublicAccounts().filter((u) => u.role === 'Department Manager');
      res.json({
        citizens: rawCitizens,
        complaints,
        departments,
        employees,
        serviceRequests,
        notifications: meta.notifications,
        activities: meta.activities,
        settings: meta.settings,
        managers,
      });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // ==================== CITIZENS CRUD ====================
  app.post('/api/citizens', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      const { citizenId = '', fullName = '', email = '', phoneNumber = '', residentialAddress = '', city = '', registrationDate = todayDate() } = req.body ?? {};
      const citizen = await runCppCommand<Citizen>([
        'add-citizen',
        String(citizenId),
        String(fullName),
        String(email),
        String(phoneNumber),
        String(residentialAddress),
        String(city),
        String(registrationDate),
      ]);
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Citizen Registered',
        activityDetail: `${citizen.fullName} (${citizen.citizenId}) added to registry`,
        actor: req.user!.name,
      });
      broadcastEvent('citizen:created', { citizen, activity });
      res.status(201).json({ citizen });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/citizens/:id', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      const { fullName = '', email = '', phoneNumber = '', residentialAddress = '', city = '', registrationDate = '' } = req.body ?? {};
      const citizen = await runCppCommand<Citizen>([
        'update-citizen',
        req.params.id,
        String(fullName),
        String(email),
        String(phoneNumber),
        String(residentialAddress),
        String(city),
        String(registrationDate),
      ]);
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Citizen Updated',
        activityDetail: `Record ${citizen.citizenId} updated`,
        actor: req.user!.name,
      });
      broadcastEvent('citizen:updated', { citizen, activity });
      res.json({ citizen });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/citizens/:id', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      await runCppCommand(['delete-citizen', req.params.id]);
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Citizen Removed',
        activityDetail: `${req.params.id} removed from registry`,
        actor: req.user!.name,
      });
      broadcastEvent('citizen:deleted', { citizenId: req.params.id, activity });
      res.json({ deleted: req.params.id });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // ==================== COMPLAINTS CRUD & WORKFLOW ====================
  app.post('/api/complaints', requireAuth, requireRole('Administrator', 'Citizen'), async (req: AuthedRequest, res) => {
    try {
      const user = req.user!;
      const body = req.body ?? {};
      const citizenId = user.role === 'Citizen' ? (user.citizenId || user.id) : String(body.citizenId || 'CIT-WALKIN');
      const citizenName = user.role === 'Citizen' ? user.name : String(body.citizenName || '');

      const raw = await runCppCommand<Complaint>([
        'add-complaint',
        '',
        citizenId,
        citizenName,
        String(body.title || ''),
        String(body.description || ''),
        String(body.category || 'Other'),
        String(body.location || ''),
        String(body.priority || 'Medium'),
        String(body.submissionDate || todayDate()),
      ]);

      const ts = nowTimestamp();
      const timeline: ComplaintTimelineStep[] = [
        {
          step: 'Complaint Submitted',
          timestamp: ts,
          actor: citizenName,
          note: `Submitted under ${raw.category} at ${raw.location}.`,
          completed: true,
        },
        { step: 'Complaint Reviewed', timestamp: '', actor: '', note: 'Pending administrative review.', completed: false },
        { step: 'Department Assigned', timestamp: '', actor: '', note: 'Awaiting department routing.', completed: false },
        { step: 'Work in Progress', timestamp: '', actor: '', note: 'Awaiting field crew assignment.', completed: false },
        { step: 'Complaint Resolved', timestamp: '', actor: '', note: 'Pending completion verification.', completed: false },
      ];

      const meta = readMetadata();
      meta.timelines[raw.complaintId] = timeline;
      writeMetadata(meta);

      const { notification, activity } = pushNotificationAndActivity({
        notifType: 'complaint_registered',
        notifTitle: 'New Complaint Registered',
        notifMessage: `${raw.complaintId} (${raw.title}) submitted by ${citizenName}.`,
        targetModule: 'complaints',
        referenceId: raw.complaintId,
        activityAction: 'Complaint Submitted',
        activityDetail: `${raw.complaintId} logged by ${citizenName}`,
        actor: citizenName,
      });

      const hydrated: Complaint = { ...raw, timeline };
      broadcastEvent('complaint:created', { ...hydrated, notification, activity });
      res.status(201).json({ complaint: hydrated });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/complaints/:id/assign', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      const { departmentId = '', employeeId = '', remarks = '' } = req.body ?? {};
      const raw = await runCppCommand<Complaint>([
        'assign-complaint',
        req.params.id,
        String(departmentId),
        String(employeeId),
        String(remarks),
      ]);

      const meta = readMetadata();
      const ts = nowTimestamp();
      const actor = req.user!.name;
      const currentTl = meta.timelines[raw.complaintId] || buildDefaultTimeline(raw);
      const nextTl = currentTl.map((t) => {
        if (t.step === 'Complaint Reviewed' && !t.completed) {
          return { ...t, completed: true, timestamp: ts, actor, note: 'Verified and cleared for dispatch.' };
        }
        if (t.step === 'Department Assigned') {
          return {
            ...t,
            completed: true,
            timestamp: ts,
            actor,
            note: `Assigned to ${raw.departmentName}${raw.assignedEmployeeName ? ` (Lead: ${raw.assignedEmployeeName})` : ''}.`,
          };
        }
        return t;
      });
      meta.timelines[raw.complaintId] = nextTl;
      if (employeeId) {
        const prevHist = meta.employeeHistories[String(employeeId)] || [];
        meta.employeeHistories[String(employeeId)] = [`Assigned ${raw.complaintId}`, ...prevHist];
      }
      writeMetadata(meta);

      const { notification, activity } = pushNotificationAndActivity({
        notifType: 'complaint_assigned',
        notifTitle: 'Complaint Assigned to Department',
        notifMessage: `${raw.complaintId} routed to ${raw.departmentName}.`,
        targetModule: 'complaints',
        referenceId: raw.complaintId,
        activityAction: 'Complaint Assigned',
        activityDetail: `${raw.complaintId} assigned to ${raw.departmentName}`,
        actor,
      });

      const hydrated: Complaint = { ...raw, timeline: nextTl };
      broadcastEvent('complaint:updated', { ...hydrated, notification, activity });
      res.json({ complaint: hydrated });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post(
    '/api/complaints/:id/status',
    requireAuth,
    requireRole('Administrator', 'Department Manager'),
    async (req: AuthedRequest, res) => {
      try {
        const user = req.user!;
        const currentAll = await runCppCommand<Complaint[]>(['complaints']);
        const existing = currentAll.find((c) => c.complaintId === req.params.id);
        if (!existing) {
          res.status(404).json({ error: 'Complaint not found.' });
          return;
        }
        if (user.role === 'Department Manager' && existing.departmentId !== user.departmentId) {
          res.status(403).json({ error: 'Managers can only update complaints assigned to their department.' });
          return;
        }

        const { status = 'In Progress', remarks = '', resolutionDetails = '' } = req.body ?? {};
        const nextStatus = String(status) as ComplaintStatus;

        const raw = await runCppCommand<Complaint>([
          'update-complaint-status',
          req.params.id,
          nextStatus,
          String(remarks),
          String(resolutionDetails),
        ]);

        const meta = readMetadata();
        const ts = nowTimestamp();
        const actor = user.name;
        const prevTl = meta.timelines[raw.complaintId] || buildDefaultTimeline(raw);

        let nextTl: ComplaintTimelineStep[];
        if (nextStatus === 'Rejected') {
          nextTl = [
            prevTl[0],
            { step: 'Complaint Reviewed', timestamp: ts, actor, note: 'Reviewed against municipal scope.', completed: true },
            { step: 'Complaint Rejected', timestamp: ts, actor, note: String(remarks || resolutionDetails || 'Closed as out-of-scope.'), completed: true },
          ];
        } else {
          const stepsOrder: ComplaintTimelineStep['step'][] = [
            'Complaint Submitted',
            'Complaint Reviewed',
            'Department Assigned',
            'Work in Progress',
            'Complaint Resolved',
          ];
          const reachIdx =
            nextStatus === 'Pending' ? 0 : nextStatus === 'Assigned' ? 2 : nextStatus === 'In Progress' ? 3 : 4;
          nextTl = stepsOrder.map((stepName, idx) => {
            const old = prevTl.find((t) => t.step === stepName);
            const done = idx <= reachIdx;
            if (done) {
              return {
                step: stepName,
                timestamp: old?.completed && old.timestamp ? old.timestamp : ts,
                actor: old?.completed && old.actor ? old.actor : actor,
                note: idx === reachIdx && remarks ? String(remarks) : old?.note || `${stepName} completed.`,
                completed: true,
              };
            }
            return old || { step: stepName, timestamp: '', actor: '', note: `Pending ${stepName.toLowerCase()}.`, completed: false };
          });
        }
        meta.timelines[raw.complaintId] = nextTl;
        if (nextStatus === 'Resolved' && raw.assignedEmployeeId) {
          const prevHist = meta.employeeHistories[raw.assignedEmployeeId] || [];
          meta.employeeHistories[raw.assignedEmployeeId] = [`Resolved ${raw.complaintId}`, ...prevHist];
        }
        writeMetadata(meta);

        const { notification, activity } = pushNotificationAndActivity({
          notifType: nextStatus === 'Resolved' ? 'complaint_resolved' : 'status_updated',
          notifTitle: nextStatus === 'Resolved' ? 'Complaint Resolved' : 'Complaint Status Updated',
          notifMessage: `${raw.complaintId} updated to ${nextStatus} by ${actor}.`,
          targetModule: 'complaints',
          referenceId: raw.complaintId,
          activityAction: `Status: ${nextStatus}`,
          activityDetail: `${raw.complaintId} updated to ${nextStatus}`,
          actor,
        });

        const hydrated: Complaint = { ...raw, timeline: nextTl };
        broadcastEvent('complaint:updated', { ...hydrated, notification, activity });
        res.json({ complaint: hydrated });
      } catch (err) {
        res.status(400).json({ error: (err as Error).message });
      }
    }
  );

  app.delete('/api/complaints/:id', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      await runCppCommand(['delete-complaint', req.params.id]);
      const meta = readMetadata();
      delete meta.timelines[req.params.id];
      writeMetadata(meta);
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Complaint Deleted',
        activityDetail: `${req.params.id} permanently removed`,
        actor: req.user!.name,
      });
      broadcastEvent('complaint:deleted', { complaintId: req.params.id, activity });
      res.json({ deleted: req.params.id });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // ==================== DEPARTMENTS CRUD ====================
  app.post('/api/departments', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      const b = req.body ?? {};
      const department = await runCppCommand<Department>([
        'add-department',
        String(b.departmentId || ''),
        String(b.departmentName || ''),
        String(b.departmentHead || ''),
        String(b.contactNumber || ''),
        String(b.email || ''),
        String(b.officeAddress || ''),
        String(b.totalEmployees || 10),
        String(b.description || ''),
      ]);
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Department Added',
        activityDetail: `${department.departmentName} established`,
        actor: req.user!.name,
      });
      broadcastEvent('department:created', { department, activity });
      res.status(201).json({ department });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/departments/:id', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      const b = req.body ?? {};
      const department = await runCppCommand<Department>([
        'update-department',
        req.params.id,
        String(b.departmentName || ''),
        String(b.departmentHead || ''),
        String(b.contactNumber || ''),
        String(b.email || ''),
        String(b.officeAddress || ''),
        b.totalEmployees !== undefined ? String(b.totalEmployees) : '',
        String(b.description || ''),
      ]);
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Department Updated',
        activityDetail: `${department.departmentId} updated`,
        actor: req.user!.name,
      });
      broadcastEvent('department:updated', { department, activity });
      res.json({ department });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/departments/:id', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      await runCppCommand(['delete-department', req.params.id]);
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Department Removed',
        activityDetail: `${req.params.id} removed`,
        actor: req.user!.name,
      });
      broadcastEvent('department:deleted', { departmentId: req.params.id, activity });
      res.json({ deleted: req.params.id });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // ==================== STAFF / EMPLOYEES CRUD ====================
  app.post(
    '/api/employees',
    requireAuth,
    requireRole('Administrator', 'Department Manager'),
    async (req: AuthedRequest, res) => {
      try {
        const user = req.user!;
        const b = req.body ?? {};
        const deptId = user.role === 'Department Manager' ? (user.departmentId || 'DEPT-01') : String(b.departmentId || 'DEPT-01');
        const raw = await runCppCommand<Employee>([
          'add-employee',
          String(b.employeeId || ''),
          String(b.fullName || ''),
          String(b.designation || ''),
          deptId,
          String(b.phoneNumber || ''),
          String(b.email || ''),
          String(b.joiningDate || todayDate()),
          String(b.employmentStatus || 'Active'),
        ]);

        const meta = readMetadata();
        const hist = [`Onboarded to ${raw.departmentName} as ${raw.designation}`];
        meta.employeeHistories[raw.employeeId] = hist;
        writeMetadata(meta);

        const { notification, activity } = pushNotificationAndActivity({
          notifType: 'employee_registered',
          notifTitle: 'New Employee Registered',
          notifMessage: `${raw.fullName} (${raw.designation}) joined ${raw.departmentName}.`,
          targetModule: 'staff',
          referenceId: raw.employeeId,
          activityAction: 'Employee Registered',
          activityDetail: `${raw.fullName} added to ${raw.departmentName}`,
          actor: user.name,
        });

        const employee: Employee = { ...raw, workHistory: hist };
        broadcastEvent('employee:created', { ...employee, notification, activity });
        res.status(201).json({ employee });
      } catch (err) {
        res.status(400).json({ error: (err as Error).message });
      }
    }
  );

  app.patch(
    '/api/employees/:id',
    requireAuth,
    requireRole('Administrator', 'Department Manager'),
    async (req: AuthedRequest, res) => {
      try {
        const user = req.user!;
        const allEmp = await runCppCommand<Employee[]>(['staff']);
        const target = allEmp.find((e) => e.employeeId === req.params.id);
        if (!target) {
          res.status(404).json({ error: 'Employee not found.' });
          return;
        }
        if (user.role === 'Department Manager' && target.departmentId !== user.departmentId) {
          res.status(403).json({ error: 'Managers can only edit employees in their department.' });
          return;
        }

        const b = req.body ?? {};
        const raw = await runCppCommand<Employee>([
          'update-employee',
          req.params.id,
          String(b.fullName || ''),
          String(b.designation || ''),
          user.role === 'Department Manager' ? '' : String(b.departmentId || ''),
          String(b.phoneNumber || ''),
          String(b.email || ''),
          String(b.joiningDate || ''),
          String(b.employmentStatus || ''),
        ]);

        const meta = readMetadata();
        const employee: Employee = {
          ...raw,
          workHistory: meta.employeeHistories[raw.employeeId] || [],
        };
        const { activity } = pushNotificationAndActivity({
          activityAction: 'Staff Updated',
          activityDetail: `Employee ${raw.employeeId} updated`,
          actor: user.name,
        });
        broadcastEvent('employee:updated', { ...employee, activity });
        res.json({ employee });
      } catch (err) {
        res.status(400).json({ error: (err as Error).message });
      }
    }
  );

  app.post(
    '/api/employees/:id/assign-task',
    requireAuth,
    requireRole('Administrator', 'Department Manager'),
    async (req: AuthedRequest, res) => {
      try {
        const user = req.user!;
        const { taskDescription = '' } = req.body ?? {};
        if (!String(taskDescription).trim()) {
          res.status(400).json({ error: 'Task description is required.' });
          return;
        }
        const raw = await runCppCommand<Employee>(['assign-employee-task', req.params.id]);
        if (user.role === 'Department Manager' && raw.departmentId !== user.departmentId) {
          res.status(403).json({ error: 'Cross-department assignment denied.' });
          return;
        }

        const meta = readMetadata();
        const prev = meta.employeeHistories[raw.employeeId] || [];
        const nextHist = [`${todayDate()}: ${String(taskDescription).trim()}`, ...prev];
        meta.employeeHistories[raw.employeeId] = nextHist;
        writeMetadata(meta);

        const employee: Employee = { ...raw, workHistory: nextHist };
        const { activity } = pushNotificationAndActivity({
          activityAction: 'Task Assigned',
          activityDetail: `Assigned "${String(taskDescription).trim()}" to ${raw.employeeId}`,
          actor: user.name,
        });
        broadcastEvent('employee:updated', { ...employee, activity });
        res.json({ employee });
      } catch (err) {
        res.status(400).json({ error: (err as Error).message });
      }
    }
  );

  app.delete(
    '/api/employees/:id',
    requireAuth,
    requireRole('Administrator', 'Department Manager'),
    async (req: AuthedRequest, res) => {
      try {
        const user = req.user!;
        const allEmp = await runCppCommand<Employee[]>(['staff']);
        const target = allEmp.find((e) => e.employeeId === req.params.id);
        if (!target) {
          res.status(404).json({ error: 'Employee not found.' });
          return;
        }
        if (user.role === 'Department Manager' && target.departmentId !== user.departmentId) {
          res.status(403).json({ error: 'Managers can only remove employees in their department.' });
          return;
        }

        await runCppCommand(['delete-employee', req.params.id]);
        const meta = readMetadata();
        delete meta.employeeHistories[req.params.id];
        writeMetadata(meta);
        const { activity } = pushNotificationAndActivity({
          activityAction: 'Staff Removed',
          activityDetail: `${target.fullName} (${req.params.id}) removed`,
          actor: user.name,
        });
        broadcastEvent('employee:deleted', { employeeId: req.params.id, departmentId: target.departmentId, activity });
        res.json({ deleted: req.params.id });
      } catch (err) {
        res.status(404).json({ error: (err as Error).message });
      }
    }
  );

  // ==================== PUBLIC SERVICES CRUD ====================
  app.post('/api/services', requireAuth, requireRole('Administrator', 'Citizen'), async (req: AuthedRequest, res) => {
    try {
      const user = req.user!;
      const b = req.body ?? {};
      const citizenId = user.role === 'Citizen' ? (user.citizenId || user.id) : String(b.citizenId || 'CIT-WALKIN');
      const citizenName = user.role === 'Citizen' ? user.name : String(b.citizenName || '');
      const serviceCategory = String(b.serviceCategory || 'Road Repair');
      const deptId = String(b.departmentId || CATEGORY_TO_DEPT[serviceCategory] || 'DEPT-07');

      const raw = await runCppCommand<ServiceRequest>([
        'add-service',
        '',
        citizenId,
        citizenName,
        serviceCategory,
        String(b.title || ''),
        deptId,
        String(b.description || ''),
        String(b.location || ''),
        todayDate(),
        String(b.notes || 'Service intake created.'),
      ]);

      const meta = readMetadata();
      const history: ServiceRequest['history'] = [
        {
          timestamp: nowTimestamp(),
          status: 'Requested',
          note: `Service request submitted by ${citizenName}.`,
          actor: citizenName,
        },
      ];
      meta.serviceHistories[raw.requestId] = history;
      writeMetadata(meta);

      const { notification, activity } = pushNotificationAndActivity({
        notifType: 'service_created',
        notifTitle: 'Service Request Created',
        notifMessage: `${raw.requestId} (${raw.serviceCategory}) submitted for ${raw.location}.`,
        targetModule: 'public-services',
        referenceId: raw.requestId,
        activityAction: 'Service Request Created',
        activityDetail: `${raw.requestId} (${raw.serviceCategory}) logged`,
        actor: citizenName,
      });

      const service: ServiceRequest = { ...raw, history };
      broadcastEvent('service:created', { ...service, notification, activity });
      res.status(201).json({ service });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/services/:id', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      const b = req.body ?? {};
      const nextStatus = String(b.status || '') as ServiceStatus;
      const raw = await runCppCommand<ServiceRequest>([
        'update-service',
        req.params.id,
        nextStatus,
        String(b.departmentId || ''),
        String(b.scheduledDate || ''),
        String(b.notes || ''),
      ]);

      const meta = readMetadata();
      const prevHist = meta.serviceHistories[raw.requestId] || [];
      const history = [
        ...prevHist,
        {
          timestamp: nowTimestamp(),
          status: raw.status,
          note: String(b.notes || `Updated to ${raw.status} (${raw.departmentName}).`),
          actor: req.user!.name,
        },
      ];
      meta.serviceHistories[raw.requestId] = history;
      writeMetadata(meta);

      const service: ServiceRequest = { ...raw, history };
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Service Request Updated',
        activityDetail: `${raw.requestId} updated to ${raw.status}`,
        actor: req.user!.name,
      });
      broadcastEvent('service:updated', { ...service, activity });
      res.json({ service });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/services/:id', requireAuth, requireRole('Administrator'), async (req: AuthedRequest, res) => {
    try {
      await runCppCommand(['delete-service', req.params.id]);
      const meta = readMetadata();
      delete meta.serviceHistories[req.params.id];
      writeMetadata(meta);
      const { activity } = pushNotificationAndActivity({
        activityAction: 'Service Request Deleted',
        activityDetail: `${req.params.id} removed`,
        actor: req.user!.name,
      });
      broadcastEvent('service:deleted', { requestId: req.params.id, activity });
      res.json({ deleted: req.params.id });
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  // ==================== NOTIFICATIONS & SETTINGS ====================
  app.post('/api/notifications/read-all', requireAuth, (_req, res) => {
    const meta = readMetadata();
    meta.notifications = meta.notifications.map((n) => ({ ...n, read: true }));
    writeMetadata(meta);
    broadcastEvent('notification:updated', { allRead: true });
    res.json({ ok: true });
  });

  app.post('/api/notifications/:id/read', requireAuth, (req, res) => {
    const meta = readMetadata();
    meta.notifications = meta.notifications.map((n) =>
      n.id === req.params.id ? { ...n, read: true } : n
    );
    writeMetadata(meta);
    res.json({ ok: true });
  });

  app.delete('/api/notifications/:id', requireAuth, (req, res) => {
    const meta = readMetadata();
    meta.notifications = meta.notifications.filter((n) => n.id !== req.params.id);
    writeMetadata(meta);
    res.json({ ok: true });
  });

  app.patch('/api/settings', requireAuth, requireRole('Administrator'), (req: AuthedRequest, res) => {
    const meta = readMetadata();
    meta.settings = { ...meta.settings, ...(req.body ?? {}) };
    writeMetadata(meta);
    broadcastEvent('settings:updated', meta.settings);
    res.json({ settings: meta.settings });
  });

  // ==================== C++ ENGINE HEALTH SUMMARY ====================
  app.get('/api/cpp/summary', requireAuth, async (_req, res) => {
    try {
      const summary = await runCppCommand(['summary']);
      res.json(summary);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CivicFlow production server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
