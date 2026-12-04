import { Meal, Range, Targets } from '../types';

export const DEFAULT_TARGETS: Targets = {
  kcal: { min: 2000, max: 2300 },
  carbs: { min: 200, max: 220 },
  protein: { min: 100, max: 130 },
  fat: { min: 70, max: 90 },
};

export interface DayTotals {
  kcal: Range; carbs: number; protein: number; fat: number;
  /** Repas avec chiffres / sans chiffres : le total ne compte que les premiers. */
  counted: number; uncounted: number; hasMacros: boolean;
}

/** Total estimé du jour : somme des fourchettes ; les repas sans chiffres sont comptés à part, jamais inventés. */
export function dayTotals(meals: Meal[]): DayTotals {
  const t: DayTotals = { kcal: { min: 0, max: 0 }, carbs: 0, protein: 0, fat: 0, counted: 0, uncounted: 0, hasMacros: false };
  for (const m of meals) {
    if (m.kcalMin === null || m.kcalMax === null) { t.uncounted++; continue; }
    t.counted++; t.kcal.min += m.kcalMin; t.kcal.max += m.kcalMax;
    if (m.macros) { t.hasMacros = true; t.carbs += m.macros.carbs; t.protein += m.macros.protein; t.fat += m.macros.fat; }
  }
  t.carbs = Math.round(t.carbs); t.protein = Math.round(t.protein); t.fat = Math.round(t.fat);
  return t;
}

export type Position = 'sous' | 'dans' | 'au-dessus';
/** Sur la valeur centrale ; neutre : ce n'est ni bien ni mal, juste où on en est. */
export const positionOf = (value: number, r: Range): Position => (value < r.min ? 'sous' : value > r.max ? 'au-dessus' : 'dans');

/** Lit les champs de saisie : entiers, min ≤ max, sinon null. */
export function parseTargets(f: Record<'kcal' | 'carbs' | 'protein' | 'fat', { min: string; max: string }>): Targets | null {
  const out: Partial<Targets> = {};
  for (const k of ['kcal', 'carbs', 'protein', 'fat'] as const) {
    const lo = Number(f[k].min.trim()), hi = Number(f[k].max.trim());
    if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < 0 || hi < lo || hi > 10000 || f[k].min.trim() === '' || f[k].max.trim() === '') return null;
    out[k] = { min: lo, max: hi };
  }
  return out as Targets;
}

/** « glucides 70 g · protéines 25 g · lipides 15 g » */
export const macrosText = (m: { carbs: number; protein: number; fat: number }) =>
  `glucides ${Math.round(m.carbs)} g · protéines ${Math.round(m.protein)} g · lipides ${Math.round(m.fat)} g`;
