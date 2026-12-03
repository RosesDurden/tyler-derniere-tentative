import { Deps } from '../deps';
import { dayKey } from '../dates';
import { WorkoutSet } from '../types';

export interface ParsedSet { exercise: string; reps: number; weightKg: number | null }

const norm = (name: string) => name.trim().toLocaleLowerCase('fr');

/** Valide la saisie ; null si quelque chose ne va pas (aucun message de reproche : l'écran reste calme). */
export function parseSetInput(exercise: string, reps: string, weight: string): ParsedSet | null {
  const name = exercise.trim();
  if (!name || name.length > 60) return null;
  if (!/^\d{1,3}$/.test(reps.trim())) return null;
  const r = Number(reps.trim());
  if (r < 1 || r > 999) return null;
  const w = weight.trim().replace(',', '.');
  if (w === '') return { exercise: name, reps: r, weightKg: null };
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(w)) return null;
  const kg = Number(w);
  if (kg > 1000) return null;
  return { exercise: name, reps: r, weightKg: kg === 0 ? null : kg };
}

export async function saveSet(deps: Deps, p: ParsedSet): Promise<WorkoutSet> {
  const now = deps.now();
  const set: WorkoutSet = { id: deps.newId(), dayKey: dayKey(now), createdAt: now.toISOString(), ...p };
  await deps.db.addSet(set);
  return set;
}

export function groupByExercise(sets: WorkoutSet[]): { exercise: string; sets: WorkoutSet[] }[] {
  const groups = new Map<string, { exercise: string; sets: WorkoutSet[] }>();
  for (const s of sets) {
    const g = groups.get(norm(s.exercise));
    if (g) g.sets.push(s); else groups.set(norm(s.exercise), { exercise: s.exercise, sets: [s] });
  }
  return [...groups.values()];
}

/** Les séries du dernier jour *passé* où l'exercice a été fait : un rappel factuel, jamais une comparaison. */
export function lastTime(all: WorkoutSet[], exercise: string, todayKey: string): WorkoutSet[] | null {
  const target = norm(exercise);
  const past = all.filter(s => s.dayKey < todayKey && norm(s.exercise) === target);
  if (past.length === 0) return null;
  const last = past.reduce((m, s) => (s.dayKey > m ? s.dayKey : m), '');
  return past.filter(s => s.dayKey === last).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function pastSessions(all: WorkoutSet[], todayKey: string): { dayKey: string; exercises: string[] }[] {
  const days = new Map<string, WorkoutSet[]>();
  for (const s of all) if (s.dayKey < todayKey) days.set(s.dayKey, [...(days.get(s.dayKey) ?? []), s]);
  return [...days.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, sets]) => ({ dayKey: day, exercises: groupByExercise(sets.sort((a, b) => a.createdAt.localeCompare(b.createdAt))).map(g => g.exercise) }));
}

export function formatSet(s: WorkoutSet): string {
  if (s.weightKg === null) return s.reps === 1 ? '1 répétition' : `${s.reps} répétitions`;
  return `${s.reps} × ${String(s.weightKg).replace('.', ',')} kg`;
}

export function exerciseNames(all: WorkoutSet[]): string[] {
  const seen = new Map<string, string>();
  for (const s of all) if (!seen.has(norm(s.exercise))) seen.set(norm(s.exercise), s.exercise);
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
}
