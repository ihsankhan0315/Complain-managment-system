import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { User, UserRole } from '../src/types/models';

export interface StoredAccount extends User {
  passwordHash: string;
  createdAt: string;
}

interface AccountsFile {
  accounts: StoredAccount[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server_data');
const ACCOUNTS_PATH = path.resolve(DATA_DIR, 'accounts.json');

// Session signing key: uses process.env.SESSION_SECRET when provided, else secure in-memory random 32 bytes
const SESSION_KEY = process.env.SESSION_SECRET
  ? crypto.createHash('sha256').update(process.env.SESSION_SECRET).digest()
  : crypto.randomBytes(32);

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readAccounts(): StoredAccount[] {
  ensureDir();
  if (!fs.existsSync(ACCOUNTS_PATH)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(ACCOUNTS_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as AccountsFile;
    return Array.isArray(parsed.accounts) ? parsed.accounts : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  ensureDir();
  fs.writeFileSync(ACCOUNTS_PATH, JSON.stringify({ accounts }, null, 2), 'utf-8');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function sanitizeAccount(acc: StoredAccount): User {
  const { passwordHash: _ignored, createdAt: _createdAt, ...user } = acc;
  return user;
}

export function needsAdminSetup(): boolean {
  const envPass = (process.env.CIVICFLOW_ADMIN_PASSCODE || '').trim();
  if (envPass.length > 0) return false;
  const accounts = readAccounts();
  return !accounts.some((a) => a.role === 'Administrator');
}

export function findAccountByEmail(email: string): StoredAccount | undefined {
  const normalized = email.trim().toLowerCase();
  return readAccounts().find((a) => a.email.toLowerCase() === normalized);
}

export function findAccountById(id: string): StoredAccount | undefined {
  return readAccounts().find((a) => a.id === id);
}

export function listPublicAccounts(): User[] {
  return readAccounts().map(sanitizeAccount);
}

export function createAccount(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  title: string;
  phone: string;
  officeOrCity: string;
  departmentId?: string;
  departmentName?: string;
  citizenId?: string;
}): User {
  const accounts = readAccounts();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email address already exists.');
  }

  const avatarMap: Record<UserRole, string> = {
    Administrator: '/src/assets/images/avatar_city_admin_1796812983016.jpg',
    'Department Manager': '/src/assets/images/avatar_dept_manager_1796812984073.jpg',
    Citizen: '/src/assets/images/avatar_citizen_user_1796812983818.jpg',
  };

  const prefix =
    input.role === 'Administrator' ? 'ADMIN' : input.role === 'Department Manager' ? 'MGR' : 'CITUSR';

  const account: StoredAccount = {
    id: `${prefix}-${Date.now().toString().slice(-6)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    role: input.role,
    title: input.title.trim(),
    phone: input.phone.trim(),
    officeOrCity: input.officeOrCity.trim(),
    departmentId: input.departmentId,
    departmentName: input.departmentName,
    citizenId: input.citizenId,
    avatar: avatarMap[input.role],
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
  };

  accounts.push(account);
  writeAccounts(accounts);
  return sanitizeAccount(account);
}

export function updateStoredAccount(userId: string, updates: Partial<User>): User | null {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) return null;
  const current = accounts[idx];
  const updated: StoredAccount = {
    ...current,
    name: updates.name?.trim() || current.name,
    title: updates.title?.trim() || current.title,
    phone: updates.phone?.trim() || current.phone,
    officeOrCity: updates.officeOrCity?.trim() || current.officeOrCity,
    email: updates.email?.trim().toLowerCase() || current.email,
  };
  accounts[idx] = updated;
  writeAccounts(accounts);
  return sanitizeAccount(updated);
}

export function verifyLogin(email: string, password: string): User | null {
  const normalized = email.trim().toLowerCase();
  const envPass = (process.env.CIVICFLOW_ADMIN_PASSCODE || '').trim();
  const accounts = readAccounts();
  const existing = accounts.find((a) => a.email.toLowerCase() === normalized);

  if (existing) {
    // If CIVICFLOW_ADMIN_PASSCODE is configured and account is Admin, env passcode overrides fallback hash
    if (existing.role === 'Administrator' && envPass.length > 0) {
      const aBuf = Buffer.from(password);
      const bBuf = Buffer.from(envPass);
      if (aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf)) {
        return sanitizeAccount(existing);
      }
      return null;
    }
    return verifyPassword(password, existing.passwordHash) ? sanitizeAccount(existing) : null;
  }

  // If CIVICFLOW_ADMIN_PASSCODE is configured in env and no admin exists yet in accounts.json
  if (envPass.length > 0 && !accounts.some((a) => a.role === 'Administrator')) {
    const aBuf = Buffer.from(password);
    const bBuf = Buffer.from(envPass);
    if (aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf)) {
      return createAccount({
        name: 'System Administrator',
        email: normalized,
        password,
        role: 'Administrator',
        title: 'Chief Municipal Operations Director',
        phone: '+1 (555) 000-0000',
        officeOrCity: 'City Hall Operations Center',
      });
    }
  }

  return null;
}

interface TokenPayload {
  uid: string;
  role: UserRole;
  exp: number;
}

export function issueSessionToken(user: User): string {
  const payload: TokenPayload = {
    uid: user.id,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_KEY).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): User | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_KEY)
      .update(encoded)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!payload.uid || Date.now() > payload.exp) return null;
    const acc = findAccountById(payload.uid);
    return acc ? sanitizeAccount(acc) : null;
  } catch {
    return null;
  }
}
