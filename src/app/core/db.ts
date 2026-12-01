import { openDB, IDBPDatabase } from 'idb';
import { Backup, ChatMessage, ID, Meal, MemoryNote, Settings, VOICE_IDS } from './types';

export interface AppDb {
  getSettings(): Promise<Settings>;
  saveSettings(patch: Partial<Settings>): Promise<Settings>;
  addMessage(m: ChatMessage): Promise<void>;
  listSessionMessages(sessionId: ID): Promise<ChatMessage[]>;
  setFeedback(messageId: ID, feedback: 'helped' | 'annoyed'): Promise<void>;
  addMeal(m: Meal): Promise<void>;
  updateMeal(m: Meal): Promise<void>;
  deleteMeal(id: ID): Promise<void>;
  listMeals(fromDayKey: string, toDayKey: string): Promise<Meal[]>;
  getMemory(): Promise<MemoryNote | null>;
  saveMemory(summary: string, now: Date): Promise<void>;
  exportAll(): Promise<Backup>;
  importAll(b: Backup): Promise<void>;
}

const DEFAULTS: Settings = { apiKey: null, reminderTime: null, voice: 'batman' };

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isKcal = (v: unknown) => v === null || (Number.isInteger(v) && (v as number) > 0);
const isObj = (v: unknown): v is any => typeof v === 'object' && v !== null;

/** Vérifie toute la forme avant de toucher à la base : une sauvegarde abîmée ne doit rien effacer. */
export function validateBackup(b: any): asserts b is Backup {
  if (!isObj(b) || b.version !== 1) throw new Error('backup-version');
  const bad = () => { throw new Error('backup-invalid'); };
  if (b.reminderTime !== null && !(typeof b.reminderTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(b.reminderTime))) bad();
  if (!(VOICE_IDS as readonly unknown[]).includes(b.voice)) bad();
  if (!Array.isArray(b.messages) || !Array.isArray(b.meals)) bad();
  for (const m of b.messages) {
    if (!isObj(m) || !isStr(m.id) || !isStr(m.sessionId) || !isStr(m.createdAt) || typeof m.text !== 'string'
      || (m.role !== 'user' && m.role !== 'coach') || (m.feedback !== undefined && m.feedback !== 'helped' && m.feedback !== 'annoyed')) bad();
  }
  for (const m of b.meals) {
    if (!isObj(m) || !isStr(m.id) || !isStr(m.dayKey) || !isStr(m.createdAt) || typeof m.text !== 'string'
      || !isKcal(m.kcalMin) || !isKcal(m.kcalMax)) bad();
  }
  if (b.memory !== null && b.memory !== undefined && !(isObj(b.memory) && typeof b.memory.summary === 'string' && typeof b.memory.updatedAt === 'string')) bad();
}

export async function openAppDb(name = 'compagnon'): Promise<AppDb> {
  const db: IDBPDatabase = await openDB(name, 1, {
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        d.createObjectStore('settings');
        d.createObjectStore('messages', { keyPath: 'id' }).createIndex('sessionId', 'sessionId');
        d.createObjectStore('meals', { keyPath: 'id' }).createIndex('dayKey', 'dayKey');
        d.createObjectStore('memory');
      }
      // Versions suivantes : « if (oldVersion < 2) { … } » sans toucher aux données existantes.
    },
  });

  const getSettings = async (): Promise<Settings> =>
  {
    const s = { ...DEFAULTS, ...((await db.get('settings', 'main')) ?? {}) };
    if (!(VOICE_IDS as readonly unknown[]).includes(s.voice)) s.voice = DEFAULTS.voice;
    return s;
  };

  const sortMessages = (l: ChatMessage[]) =>
    l.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    getSettings,
    async saveSettings(patch) {
      const next = { ...(await getSettings()), ...patch };
      await db.put('settings', next, 'main');
      return next;
    },
    async addMessage(m) { await db.put('messages', m); },
    async listSessionMessages(sessionId) {
      return sortMessages(await db.getAllFromIndex('messages', 'sessionId', sessionId));
    },
    async setFeedback(messageId, feedback) {
      const m = await db.get('messages', messageId);
      if (m) await db.put('messages', { ...m, feedback });
    },
    async addMeal(m) { await db.put('meals', m); },
    async updateMeal(m) { await db.put('meals', m); },
    async deleteMeal(id) { await db.delete('meals', id); },
    async listMeals(from, to) {
      const all: Meal[] = await db.getAllFromIndex('meals', 'dayKey', IDBKeyRange.bound(from, to));
      return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async getMemory() {
      const m: MemoryNote | undefined = await db.get('memory', 'main');
      return m && m.summary ? m : null;
    },
    async saveMemory(summary, now) {
      if (!summary) await db.delete('memory', 'main');
      else await db.put('memory', { summary, updatedAt: now.toISOString() }, 'main');
    },
    async exportAll() {
      const s = await getSettings();
      return {
        version: 1,
        exportedAt: new Date().toISOString(),
        reminderTime: s.reminderTime,
        voice: s.voice,
        messages: sortMessages(await db.getAll('messages')),
        meals: await db.getAll('meals'),
        memory: (await db.get('memory', 'main')) ?? null,
      };
    },
    async importAll(b) {
      validateBackup(b);
      const tx = db.transaction(['messages', 'meals', 'memory', 'settings'], 'readwrite');
      await tx.objectStore('messages').clear();
      await tx.objectStore('meals').clear();
      await tx.objectStore('memory').clear();
      for (const m of b.messages) await tx.objectStore('messages').put(m);
      for (const m of b.meals) await tx.objectStore('meals').put(m);
      if (b.memory) await tx.objectStore('memory').put(b.memory, 'main');
      const cur = { ...DEFAULTS, ...((await tx.objectStore('settings').get('main')) ?? {}) };
      await tx.objectStore('settings').put({ ...cur, reminderTime: b.reminderTime, voice: b.voice }, 'main');
      await tx.done;
    },
  };
}
