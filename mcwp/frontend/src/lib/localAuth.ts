import type { User } from './types'

const USERS_KEY = 'mcwp_static_users_v1'
const SESSION_KEY = 'mcwp_static_session_v1'
const TOKEN_KEY = 'mcwp_token'

export interface LocalUserRecord {
  id: number
  email: string
  full_name: string
  role: string
  org_id: number | null
  salt: string
  password_hash: string
  is_active: boolean
  created_at: string
}

const demoAccounts = [
  { email: 'admin@mcwp.local', password: 'Admin123!', full_name: 'System Administrator', role: 'admin' },
  { email: 'researcher@mcwp.local', password: 'Research123!', full_name: 'Demo Researcher', role: 'researcher' },
  { email: 'manager@mcwp.local', password: 'Manager123!', full_name: 'Demo Lab Manager', role: 'manager' },
]

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return toHex(new Uint8Array(digest))
}

function randomSalt(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(16)))
}

function readUsers(): LocalUserRecord[] {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? (JSON.parse(raw) as LocalUserRecord[]) : []
  } catch {
    return []
  }
}

function writeUsers(users: LocalUserRecord[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function publicUser(user: LocalUserRecord): User {
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    org_id: user.org_id,
  }
}

export async function ensureDemoUsers(): Promise<void> {
  const users = readUsers()
  let changed = false
  for (const account of demoAccounts) {
    if (users.some((user) => user.email === account.email)) continue
    const salt = randomSalt()
    users.push({
      id: users.length ? Math.max(...users.map((user) => user.id)) + 1 : 1,
      email: account.email,
      full_name: account.full_name,
      role: account.role,
      org_id: null,
      salt,
      password_hash: await hashPassword(account.password, salt),
      is_active: true,
      created_at: new Date().toISOString(),
    })
    changed = true
  }
  if (changed) writeUsers(users)
}

export async function registerLocal(fullName: string, email: string, password: string): Promise<User> {
  await ensureDemoUsers()
  const normalized = email.trim().toLowerCase()
  const users = readUsers()
  if (users.some((user) => user.email === normalized)) {
    throw new Error('Email already registered. Sign in instead.')
  }
  const salt = randomSalt()
  const user: LocalUserRecord = {
    id: users.length ? Math.max(...users.map((item) => item.id)) + 1 : 1,
    email: normalized,
    full_name: fullName.trim(),
    role: 'researcher',
    org_id: null,
    salt,
    password_hash: await hashPassword(password, salt),
    is_active: true,
    created_at: new Date().toISOString(),
  }
  writeUsers([...users, user])
  setLocalSession(publicUser(user))
  return publicUser(user)
}

export async function loginLocal(email: string, password: string): Promise<User> {
  await ensureDemoUsers()
  const normalized = email.trim().toLowerCase()
  const user = readUsers().find((item) => item.email === normalized)
  if (!user || !user.is_active) throw new Error('Incorrect email or password')
  const hash = await hashPassword(password, user.salt)
  if (hash !== user.password_hash) throw new Error('Incorrect email or password')
  setLocalSession(publicUser(user))
  return publicUser(user)
}

export function currentLocalUser(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export function setLocalSession(user: User): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  localStorage.setItem(TOKEN_KEY, `static.${user.id}.${Date.now()}`)
}

export function clearLocalSession(): void {
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem(TOKEN_KEY)
}
