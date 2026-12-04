import { Deps } from '../deps';
import { AiError, AiErrorKind, MODEL_LIGHT } from '../ai/client';
import { Macros, Meal, MOODS } from '../types';
import { findRecipe } from '../recipes-gen';
import { forPortions } from '../recipes';
import { dayKey } from '../dates';

export interface MealEstimate { kcalMin: number; kcalMax: number; macros?: Macros }
export type EstimateResult = { ok: true; estimate: MealEstimate } | { ok: false; reason: AiErrorKind | 'invalid'; status?: number; detail?: string };

const SYSTEM =
  'Estime les calories et les macronutriments d\'un repas décrit en français. Réponds UNIQUEMENT par un JSON de la forme ' +
  '{"kcalMin":<entier>,"kcalMax":<entier>,"proteines":<grammes>,"glucides":<grammes>,"lipides":<grammes>} (fourchette réaliste pour les calories, valeur centrale en grammes), sans aucun commentaire ni jugement.';

const num = (v: unknown) => {
  if (typeof v === 'number') return Math.round(v);
  if (typeof v === 'string') { const t = v.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); if (/^\d+(\.\d+)?$/.test(t)) return Math.round(Number(t)); }
  return NaN;
};
const valid = (kcalMin: number, kcalMax: number): MealEstimate | null =>
  Number.isInteger(kcalMin) && Number.isInteger(kcalMax) && kcalMin > 0 && kcalMin <= kcalMax && kcalMax <= 6000 ? { kcalMin, kcalMax } : null;

/** Lit le JSON demandé ; à défaut, une phrase du type « environ 1 200 à 1 600 kcal ». */
export function parseEstimate(raw: string): MealEstimate | null {
  const m = raw.match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const o = JSON.parse(m[0]);
      const r = valid(num(o?.kcalMin ?? o?.kcal_min ?? o?.min), num(o?.kcalMax ?? o?.kcal_max ?? o?.max));
      if (r) {
        const protein = num(o?.proteines ?? o?.protein), carbs = num(o?.glucides ?? o?.carbs), fat = num(o?.lipides ?? o?.fat);
        const ok = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1500;
        return ok(protein) && ok(carbs) && ok(fat) ? { ...r, macros: { protein, carbs, fat } } : r;
      }
    } catch { /* on essaie la phrase */ }
  }
  const t = raw.match(/(\d[\d\s\u00a0\u202f.,]*)\s*(?:-|–|—|à|a|et|to)\s*(\d[\d\s\u00a0\u202f.,]*?)\s*kcal/i);
  return t ? valid(num(t[1].trim()), num(t[2].trim())) : null;
}

/** Saisie manuelle : entier entre 1 et 20000. */
export function parseManualKcal(input: string): number | null {
  const t = input.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n > 0 && n <= 20000 ? n : null;
}

/** Utilisé pour un repas à la fois, jamais pour l'historique. */
export async function estimateMeal(deps: Deps, text: string): Promise<EstimateResult> {
  if (!text.trim()) return { ok: false, reason: 'invalid' };
  try {
    const raw = await deps.ask({ model: MODEL_LIGHT, system: SYSTEM, messages: [{ role: 'user', content: text }], maxTokens: 600 });
    const estimate = parseEstimate(raw);
    return estimate ? { ok: true, estimate } : { ok: false, reason: 'invalid', detail: raw.trim().slice(0, 160) };
  } catch (e) {
    return e instanceof AiError ? { ok: false, reason: e.kind, status: e.status, detail: e.detail } : { ok: false, reason: 'invalid' };
  }
}

export interface MealExtras { recipeId?: string; mood?: Meal['mood']; context?: string; eatenAt?: Date }

/** Heure corrigée : jusqu'à 48 h en arrière, jamais dans le futur ; la journée suit la règle de 4 h. */
export function resolveEatenAt(now: Date, wanted: Date | undefined): { createdAt: string; dayKey: string; eatenAt?: string } | null {
  if (!wanted) return { createdAt: now.toISOString(), dayKey: dayKey(now) };
  const t = wanted.getTime();
  if (Number.isNaN(t) || t > now.getTime() || now.getTime() - t > 48 * 3600 * 1000) return null;
  return { createdAt: wanted.toISOString(), dayKey: dayKey(wanted), eatenAt: wanted.toISOString() };
}

export async function saveMeal(deps: Deps, text: string, kcal: MealEstimate | null, extras: MealExtras = {}): Promise<Meal> {
  const when = resolveEatenAt(deps.now(), extras.eatenAt);
  if (!when) throw new Error('eaten-at');
  const meal: Meal = {
    id: deps.newId(), dayKey: when.dayKey, createdAt: when.createdAt, text: text.trim(),
    kcalMin: kcal?.kcalMin ?? null, kcalMax: kcal?.kcalMax ?? null,
  };
  if (kcal?.macros) meal.macros = kcal.macros;
  if (when.eatenAt) meal.eatenAt = when.eatenAt;
  if (extras.recipeId) meal.recipeId = extras.recipeId;
  if (extras.mood && (MOODS as readonly string[]).includes(extras.mood)) meal.mood = extras.mood;
  const ctx = extras.context?.trim().slice(0, 140);
  if (ctx) meal.context = ctx;
  await deps.db.addMeal(meal);
  return meal;
}

/** Ce qu'on envoie à l'estimation : pour un repas issu d'une recette, la portion avec ses quantités. */
export function describeForEstimate(m: Meal): string {
  const r = m.recipeId ? findRecipe(m.recipeId) : null;
  return r ? `${r.title}, 1 portion : ${forPortions(r, 1).ingredients.join(', ')}` : m.text;
}

/** Estime un repas déjà noté et enregistre le résultat ; silencieux en cas d'échec (le repas reste dans « À estimer »). */
export async function estimateAndStore(deps: Deps, m: Meal): Promise<boolean> {
  try {
    const r = await estimateMeal(deps, describeForEstimate(m));
    if (!r.ok) return false;
    await deps.db.updateMeal({ ...m, kcalMin: r.estimate.kcalMin, kcalMax: r.estimate.kcalMax, ...(r.estimate.macros ? { macros: r.estimate.macros } : {}) });
    return true;
  } catch { return false; }
}
