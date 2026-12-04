import { Backup, Meal } from '../types';

const byId = <T extends { id: string }>(local: T[], remote: T[], gone: Set<string>, pick: (l: T, r: T) => T = l => l): T[] => {
  const out = new Map<string, T>();
  for (const x of local) if (!gone.has(x.id)) out.set(x.id, x);
  for (const x of remote) {
    if (gone.has(x.id)) continue;
    const mine = out.get(x.id);
    out.set(x.id, mine ? pick(mine, x) : x);
  }
  return [...out.values()];
};

/** Un repas existant des deux côtés : cet appareil l'emporte, mais ce qui lui manque (chiffres, humeur, contexte) est complété. */
const meal = (l: Meal, r: Meal): Meal => ({
  ...l,
  ...(l.kcalMin === null && r.kcalMin !== null ? { kcalMin: r.kcalMin, kcalMax: r.kcalMax } : {}),
  ...(l.macros === undefined && r.macros !== undefined ? { macros: r.macros } : {}),
  ...(l.mood === undefined && r.mood !== undefined ? { mood: r.mood } : {}),
  ...(l.context === undefined && r.context !== undefined ? { context: r.context } : {}),
});

/** Réunit deux sauvegardes sans rien perdre : union par identifiant, suppressions respectées, réglages de cet appareil gardés. */
export function mergeBackups(local: Backup, remote: Backup, now: Date): Backup {
  const deleted = [...new Set([...(local.deleted ?? []), ...(remote.deleted ?? [])])].slice(-500);
  const gone = new Set(deleted);
  const memory = local.memory && remote.memory
    ? (local.memory.updatedAt >= remote.memory.updatedAt ? local.memory : remote.memory)
    : (local.memory ?? remote.memory ?? null);
  return {
    version: 1,
    exportedAt: now.toISOString(),
    reminderTime: local.reminderTime,
    voice: local.voice,
    messages: byId(local.messages, remote.messages, gone).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    meals: byId(local.meals, remote.meals, gone, meal),
    memory,
    sets: byId(local.sets ?? [], remote.sets ?? [], gone),
    wins: byId(local.wins ?? [], remote.wins ?? [], gone),
    xp: byId(local.xp ?? [], remote.xp ?? [], gone),
    checkins: byId(local.checkins ?? [], remote.checkins ?? [], gone),
    favorites: [...new Set([...(local.favorites ?? []), ...(remote.favorites ?? [])])].slice(0, 500),
    observationStart: local.observationStart ?? remote.observationStart ?? null,
    observationEnd: local.observationStart ? (local.observationEnd ?? null) : (remote.observationEnd ?? null),
    deleted,
    ...((local.targets ?? remote.targets) ? { targets: (local.targets ?? remote.targets)! } : {}),
  };
}
