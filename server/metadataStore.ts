import fs from 'fs';
import path from 'path';
import type {
  ActivityLog,
  ComplaintTimelineStep,
  Notification,
  NotificationType,
  ServiceRequest,
  SystemSettings,
} from '../src/types/models';

export interface MetadataState {
  timelines: Record<string, ComplaintTimelineStep[]>;
  serviceHistories: Record<string, ServiceRequest['history']>;
  employeeHistories: Record<string, string[]>;
  notifications: Notification[];
  activities: ActivityLog[];
  settings: SystemSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'server_data');
const META_PATH = path.resolve(DATA_DIR, 'metadata.json');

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

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readMetadata(): MetadataState {
  ensureDir();
  if (!fs.existsSync(META_PATH)) {
    const initial: MetadataState = {
      timelines: {},
      serviceHistories: {},
      employeeHistories: {},
      notifications: [],
      activities: [],
      settings: DEFAULT_SETTINGS,
    };
    fs.writeFileSync(META_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(META_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<MetadataState>;
    return {
      timelines: parsed.timelines || {},
      serviceHistories: parsed.serviceHistories || {},
      employeeHistories: parsed.employeeHistories || {},
      notifications: parsed.notifications || [],
      activities: parsed.activities || [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    };
  } catch {
    return {
      timelines: {},
      serviceHistories: {},
      employeeHistories: {},
      notifications: [],
      activities: [],
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function writeMetadata(state: MetadataState): void {
  ensureDir();
  fs.writeFileSync(META_PATH, JSON.stringify(state, null, 2), 'utf-8');
}

export function nowTimestamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function pushNotificationAndActivity(opts: {
  notifType?: NotificationType;
  notifTitle?: string;
  notifMessage?: string;
  targetModule?: Notification['targetModule'];
  referenceId?: string;
  activityAction: string;
  activityDetail: string;
  actor: string;
}): { notification?: Notification; activity: ActivityLog } {
  const meta = readMetadata();
  const ts = nowTimestamp();

  let notification: Notification | undefined;
  if (opts.notifType && opts.notifTitle && opts.notifMessage) {
    notification = {
      id: `NTF-${Date.now().toString().slice(-6)}`,
      type: opts.notifType,
      title: opts.notifTitle,
      message: opts.notifMessage,
      timestamp: ts,
      read: false,
      targetModule: opts.targetModule,
      referenceId: opts.referenceId,
    };
    meta.notifications = [notification, ...meta.notifications].slice(0, 100);
  }

  const activity: ActivityLog = {
    id: `ACT-${Date.now().toString().slice(-6)}`,
    action: opts.activityAction,
    detail: opts.activityDetail,
    actor: opts.actor,
    timestamp: ts,
  };
  meta.activities = [activity, ...meta.activities].slice(0, 50);

  writeMetadata(meta);
  return { notification, activity };
}
