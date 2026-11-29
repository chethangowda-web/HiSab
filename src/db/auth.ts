import type { User } from '../domain/types';
import { db, newId } from './db';

const PIN_RE = /^\d{4}$/;

/** Hashes a 4-digit PIN locally so plain PINs are never stored in IndexedDB. */
export async function hashPin(pin: string): Promise<string> {
  const input = `bolihisab-pin:${pin.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv:${(h >>> 0).toString(16)}`;
}

export async function listUsers(): Promise<User[]> {
  const all = await db.users.toArray();
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function getActiveUser(): Promise<User | null> {
  const row = await db.settings.get('activeUserId');
  if (!row || typeof row.value !== 'string') return null;
  const user = await db.users.get(row.value);
  return user ?? null;
}

/** Moves any pre-login records (without userId) onto the single user account on this device. */
export async function adoptLegacyRecords(userId: string): Promise<void> {
  const unownedEntries = await db.entries.filter((e) => !e.userId).toArray();
  if (unownedEntries.length > 0) {
    await db.entries.bulkPut(unownedEntries.map((e) => ({ ...e, userId })));
  }
  const unownedEmployers = await db.employers.filter((e) => !e.userId).toArray();
  if (unownedEmployers.length > 0) {
    await db.employers.bulkPut(unownedEmployers.map((e) => ({ ...e, userId })));
  }
}

async function activateUser(user: User): Promise<void> {
  await db.settings.put({ key: 'activeUserId', value: user.id });
  await db.settings.put({ key: 'workerName', value: user.name });
}

export type AuthResult =
  | { ok: true; user: User }
  | { ok: false; error: 'name_required' | 'invalid_pin' | 'pin_required' | 'wrong_pin' | 'not_found' };

/**
 * Signs into an existing profile matching `name` (verifying PIN if set), or creates a new local profile.
 * Works completely offline with no external backend dependency.
 */
export async function signInOrCreateUser(input: {
  name: string;
  phone?: string;
  pin?: string;
}): Promise<AuthResult> {
  const cleanName = input.name.trim().replace(/\s+/g, ' ');
  if (!cleanName) return { ok: false, error: 'name_required' };

  const cleanPhone = input.phone?.trim() || undefined;
  const cleanPin = input.pin?.trim() || '';
  if (cleanPin && !PIN_RE.test(cleanPin)) return { ok: false, error: 'invalid_pin' };

  const existing = (await db.users.toArray()).find((u) => u.name.toLowerCase() === cleanName.toLowerCase());
  if (existing) {
    if (existing.pinHash) {
      if (!cleanPin) return { ok: false, error: 'pin_required' };
      const candidate = await hashPin(cleanPin);
      if (candidate !== existing.pinHash) return { ok: false, error: 'wrong_pin' };
    }
    await activateUser(existing);
    return { ok: true, user: existing };
  }

  const isFirstUser = (await db.users.count()) === 0;
  const user: User = {
    id: newId(),
    name: cleanName,
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    ...(cleanPin ? { pinHash: await hashPin(cleanPin) } : {}),
    createdAt: Date.now(),
  };
  await db.users.put(user);
  if (isFirstUser) await adoptLegacyRecords(user.id);
  await activateUser(user);
  return { ok: true, user };
}

/** Signs into a saved profile chip by ID, verifying its 4-digit PIN if set. */
export async function loginUserById(userId: string, pin = ''): Promise<AuthResult> {
  const user = await db.users.get(userId);
  if (!user) return { ok: false, error: 'not_found' };
  if (user.pinHash) {
    const cleanPin = pin.trim();
    if (!cleanPin) return { ok: false, error: 'pin_required' };
    if ((await hashPin(cleanPin)) !== user.pinHash) return { ok: false, error: 'wrong_pin' };
  }
  await activateUser(user);
  return { ok: true, user };
}

/** Updates or clears the 4-digit PIN on a user's profile. */
export async function setUserPin(userId: string, pin: string): Promise<{ ok: true; user: User } | { ok: false; error: 'invalid_pin' | 'not_found' }> {
  const user = await db.users.get(userId);
  if (!user) return { ok: false, error: 'not_found' };
  const cleanPin = pin.trim();
  if (cleanPin && !PIN_RE.test(cleanPin)) return { ok: false, error: 'invalid_pin' };
  const updated: User = { ...user, pinHash: cleanPin ? await hashPin(cleanPin) : undefined };
  await db.users.put(updated);
  return { ok: true, user: updated };
}

export async function logoutUser(): Promise<void> {
  await db.settings.delete('activeUserId');
}
