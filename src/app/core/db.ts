import { openDB, IDBPDatabase } from 'idb';
import { Backup, ChatMessage, CheckIn, ID, Meal, MemoryNote, MOODS, Settings, VOICE_IDS, WorkoutSet, Win, XpEvent } from './types';
import { isFavoriteId } from './recipes-gen';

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
  addSet(s: WorkoutSet): Promise<void>;
  deleteSet(id: ID): Promise<void>;
  listSets(fromDayKey: string, toDayKey: string): Promise<WorkoutSet[]>;
  addWin(w: Win): Promise<void>;
  deleteWin(id: ID): Promise<void>;
  listWins(fromDayKey: string, toDayKey: string): Promise<Win[]>;
  /** Les plus récentes d'abord. */
  listRecentWins(limit: number): Promise<Win[]>;
  addCheckin(c: CheckIn): Promise<void>;
  listCheckins(fromDayKey: string, toDayKey: string): Promise<CheckIn[]>;
  deleteCheckin(id: ID): Promise<void>;
  addXp(e: XpEvent): Promise<void>;
  listXp(fromDayKey: string, toDayKey: string): Promise<XpEvent[]>;
  getMemory(): Promise<MemoryNote | null>;
  saveMemory(summary: string, now: Date): Promise<void>;
  exportAll(): Promise<Backup>;
  importAll(b: Backup): Promise<void>;
}

const DEFAULTS: Settings = { apiKey: null, reminderTime: null, voice: 'batman', showXp: true, imageKey: null, favorites: [], observationStart: null, observationEnd: null };

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isKcal = (v: unknown) => v === null || (Number.isInteger(v) && (v as number) > 0);
const isGram = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 2000;
const isMacros = (v: unknown) => isObj(v) && isGram(v.protein) && isGram(v.carbs) && isGram(v.fat);
export const isTargets = (v: unknown): boolean => isObj(v) && ['kcal', 'carbs', 'protein', 'fat'].every(k => isObj(v[k]) && Number.isFinite(v[k].min) && Number.isFinite(v[k].max) && v[k].min >= 0 && v[k].max >= v[k].min && v[k].max <= 10000);
const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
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
    if ((m.mood !== undefined && !(MOODS as readonly unknown[]).includes(m.mood))
      || (m.context !== undefined && !(typeof m.context === 'string' && m.context.length <= 140))
      || (m.eatenAt !== undefined && !(typeof m.eatenAt === 'string' && !Number.isNaN(Date.parse(m.eatenAt))))
      || (m.recipeId !== undefined && !isFavoriteId(m.recipeId))
      || (m.late !== undefined && typeof m.late !== 'boolean')
      || (m.macros !== undefined && !isMacros(m.macros))) bad();
  }
  const opt = (v: unknown) => v === undefined ? [] : Array.isArray(v) ? v : bad() as never;
  for (const s of opt(b.sets)) {
    if (!isObj(s) || !isStr(s.id) || !isDay(s.dayKey) || !isStr(s.createdAt) || !isStr(s.exercise) || s.exercise.length > 60
      || !Number.isInteger(s.reps) || s.reps < 1 || s.reps > 999
      || !(s.weightKg === null || (typeof s.weightKg === 'number' && s.weightKg >= 0 && s.weightKg <= 1000))) bad();
  }
  for (const w of opt(b.wins)) {
    if (!isObj(w) || !isStr(w.id) || !isDay(w.dayKey) || !isStr(w.createdAt) || !isStr(w.text) || w.text.length > 280) bad();
  }
  for (const e of opt(b.xp)) {
    if (!isObj(e) || !isStr(e.id) || !isDay(e.dayKey) || !isStr(e.createdAt) || !['set', 'session', 'win', 'meal'].includes(e.kind)
      || !Number.isInteger(e.points) || e.points < 0 || e.points > 100) bad();
  }
  for (const c of opt(b.checkins)) {
    if (!isObj(c) || !isStr(c.id) || !isDay(c.dayKey) || !isStr(c.createdAt) || Number.isNaN(Date.parse(c.createdAt)) || !(MOODS as readonly unknown[]).includes(c.mood)) bad();
  }
  for (const k of ['observationStart', 'observationEnd'] as const) {
    if (b[k] !== undefined && b[k] !== null && !(isDay(b[k]) && !Number.isNaN(Date.parse(b[k])))) bad();
  }
  if (b.targets !== undefined && !isTargets(b.targets)) bad();
  for (const f of opt(b.favorites)) if (!isFavoriteId(f)) bad();
  if (b.favorites !== undefined && b.favorites.length > 500) bad();
  for (const d of opt(b.deleted)) if (!isStr(d)) bad();
  if (b.deleted !== undefined && b.deleted.length > 500) bad();
  if (b.memory !== null && b.memory !== undefined && !(isObj(b.memory) && typeof b.memory.summary === 'string' && typeof b.memory.updatedAt === 'string')) bad();
}

export async function openAppDb(name = 'compagnon'): Promise<AppDb> {
  const db: IDBPDatabase = await openDB(name, 4, {
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        d.createObjectStore('settings');
        d.createObjectStore('messages', { keyPath: 'id' }).createIndex('sessionId', 'sessionId');
        d.createObjectStore('meals', { keyPath: 'id' }).createIndex('dayKey', 'dayKey');
        d.createObjectStore('memory');
      }
      if (oldVersion < 2) {
        d.createObjectStore('sets', { keyPath: 'id' }).createIndex('dayKey', 'dayKey');
        d.createObjectStore('wins', { keyPath: 'id' }).createIndex('dayKey', 'dayKey');
      }
      if (oldVersion < 3) {
        d.createObjectStore('xp', { keyPath: 'id' }).createIndex('dayKey', 'dayKey');
      }
      if (oldVersion < 4) {
        d.createObjectStore('checkins', { keyPath: 'id' }).createIndex('dayKey', 'dayKey');
      }
      // Versions suivantes : « if (oldVersion < 4) { … } » sans toucher aux données existantes.
    },
  });

  /** Mémorise les suppressions (500 dernières) pour que la synchronisation ne ressuscite pas un élément effacé. */
  const forget = async (id: string) => {
    const s = (await db.get('settings', 'main')) ?? {};
    const list = [...((s.syncDeleted as string[] | undefined) ?? []).filter((x: string) => x !== id), id].slice(-500);
    await db.put('settings', { ...s, syncDeleted: list }, 'main');
  };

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
    async deleteMeal(id) { await db.delete('meals', id); await forget(id); },
    async listMeals(from, to) {
      const all: Meal[] = await db.getAllFromIndex('meals', 'dayKey', IDBKeyRange.bound(from, to));
      return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async addSet(s) { await db.put('sets', s); },
    async deleteSet(id) { await db.delete('sets', id); await forget(id); },
    async listSets(from, to) {
      const all: WorkoutSet[] = await db.getAllFromIndex('sets', 'dayKey', IDBKeyRange.bound(from, to));
      return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async addWin(w) { await db.put('wins', w); },
    async deleteWin(id) { await db.delete('wins', id); await forget(id); },
    async listWins(from, to) {
      const all: Win[] = await db.getAllFromIndex('wins', 'dayKey', IDBKeyRange.bound(from, to));
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async listRecentWins(limit) {
      const all: Win[] = await db.getAll('wins');
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    },
    async addCheckin(c) { await db.put('checkins', c); },
    async listCheckins(from, to) { return db.getAllFromIndex('checkins', 'dayKey', IDBKeyRange.bound(from, to)); },
    async deleteCheckin(id) { await db.delete('checkins', id); await forget(id); },
    async addXp(e) { await db.put('xp', e); },
    async listXp(from, to) {
      const all: XpEvent[] = await db.getAllFromIndex('xp', 'dayKey', IDBKeyRange.bound(from, to));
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
        sets: await db.getAll('sets'),
        wins: await db.getAll('wins'),
        xp: await db.getAll('xp'),
        checkins: await db.getAll('checkins'),
        favorites: s.favorites,
        observationStart: s.observationStart,
        observationEnd: s.observationEnd,
        deleted: s.syncDeleted ?? [],
        ...(s.targets ? { targets: s.targets } : {}),
      };
    },
    async importAll(b) {
      validateBackup(b);
      const tx = db.transaction(['messages', 'meals', 'memory', 'settings', 'sets', 'wins', 'xp', 'checkins'], 'readwrite');
      await tx.objectStore('messages').clear();
      await tx.objectStore('meals').clear();
      await tx.objectStore('memory').clear();
      await tx.objectStore('sets').clear();
      await tx.objectStore('wins').clear();
      for (const m of b.messages) await tx.objectStore('messages').put(m);
      for (const m of b.meals) await tx.objectStore('meals').put(m);
      // Une sauvegarde sans champ XP (ancienne) laisse l'XP existante intacte : elle ne redescend jamais.
      if (b.xp !== undefined) {
        await tx.objectStore('xp').clear();
        for (const e of b.xp) await tx.objectStore('xp').put(e);
      }
      if (b.checkins !== undefined) {
        await tx.objectStore('checkins').clear();
        for (const c of b.checkins) await tx.objectStore('checkins').put(c);
      }
      for (const s of b.sets ?? []) await tx.objectStore('sets').put(s);
      for (const w of b.wins ?? []) await tx.objectStore('wins').put(w);
      if (b.memory) await tx.objectStore('memory').put(b.memory, 'main');
      const cur = { ...DEFAULTS, ...((await tx.objectStore('settings').get('main')) ?? {}) };
      await tx.objectStore('settings').put({ ...cur, reminderTime: b.reminderTime, voice: b.voice, ...(b.favorites !== undefined ? { favorites: b.favorites } : {}), ...(b.observationStart !== undefined ? { observationStart: b.observationStart } : {}), ...(b.observationEnd !== undefined ? { observationEnd: b.observationEnd } : {}), ...(b.deleted !== undefined ? { syncDeleted: b.deleted } : {}), ...(b.targets !== undefined ? { targets: b.targets } : {}) }, 'main');
      await tx.done;
    },
  };
}
