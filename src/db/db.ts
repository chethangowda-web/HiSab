import Dexie, { type Table } from 'dexie';
import type { Employer, Entry, User } from '../domain/types';

export interface SettingRow {
  key: string;
  value: unknown;
}

/** The worker's own recording behind an entry ("voice proof"). Stored only on this device. */
export interface Clip {
  id: string;
  blob: Blob;
  mime: string;
  durationMs: number;
  createdAt: number;
}

class BoliDB extends Dexie {
  entries!: Table<Entry, string>;
  employers!: Table<Employer, string>;
  settings!: Table<SettingRow, string>;
  clips!: Table<Clip, string>;
  users!: Table<User, string>;

  constructor() {
    super('bolihisab');
    this.version(1).stores({
      entries: 'id, employerId, date',
      employers: 'id, name',
      settings: 'key',
    });
    // v2: voice proof clips. Existing rows are kept as they are.
    this.version(2).stores({
      entries: 'id, employerId, date, clipId',
      employers: 'id, name',
      settings: 'key',
      clips: 'id',
    });
    // v3: simple per-user profiles isolating each worker's khata on a shared phone.
    this.version(3).stores({
      entries: 'id, userId, employerId, date, clipId',
      employers: 'id, userId, name',
      settings: 'key',
      clips: 'id',
      users: 'id, name',
    });
  }
}

export const db = new BoliDB();

export const newId = () => crypto.randomUUID();

export async function addEntry(e: Entry): Promise<void> {
  await db.entries.put(e);
}

export async function listEntries(userId?: string): Promise<Entry[]> {
  if (!userId) return db.entries.toArray();
  return db.entries.where('userId').equals(userId).toArray();
}

export async function listEmployers(userId?: string): Promise<Employer[]> {
  if (!userId) return db.employers.toArray();
  return db.employers.where('userId').equals(userId).toArray();
}

export async function findOrCreateEmployer(name: string, userId?: string): Promise<Employer> {
  const clean = name.trim();
  const pool = await listEmployers(userId);
  const existing = pool.find((e) => e.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  const created: Employer = { id: newId(), name: clean, ...(userId ? { userId } : {}) };
  await db.employers.put(created);
  return created;
}

/** Marks an entry as confirmed by the employer. No-op for an unknown id. */
export async function confirmByEmployer(id: string): Promise<void> {
  await db.entries.update(id, { source: 'employer_confirmed' });
}

/** Changes amount and date. An edit voids any employer confirmation, so it goes back to worker-recorded. */
export async function updateEntry(id: string, patch: { amount: number; date: string }): Promise<void> {
  await db.entries.update(id, { amount: patch.amount, date: patch.date, source: 'worker' });
}

/** Deletes an entry, and its voice clip once no other entry (another day of the same sentence) uses it. */
export async function deleteEntry(id: string): Promise<void> {
  const entry = await db.entries.get(id);
  await db.entries.delete(id);
  if (entry?.clipId && (await db.entries.where('clipId').equals(entry.clipId).count()) === 0) {
    await db.clips.delete(entry.clipId);
  }
}

/** Removes an employer along with all their ledger entries and any orphaned voice clips. */
export async function deleteEmployer(id: string): Promise<void> {
  const rows = await db.entries.where('employerId').equals(id).toArray();
  for (const row of rows) await deleteEntry(row.id);
  await db.employers.delete(id);
}

export async function saveClip(blob: Blob, durationMs: number): Promise<string> {
  const id = newId();
  await db.clips.put({ id, blob, mime: blob.type || 'audio/webm', durationMs, createdAt: Date.now() });
  return id;
}

export const getClip = (id: string): Promise<Clip | undefined> => db.clips.get(id);
