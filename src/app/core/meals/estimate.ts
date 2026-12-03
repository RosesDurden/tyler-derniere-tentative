import { Deps } from '../deps';
import { AiError, AiErrorKind, MODEL_LIGHT } from '../ai/client';
import { Meal, MOODS } from '../types';
import { dayKey } from '../dates';

export interface MealEstimate { kcalMin: number; kcalMax: number }
export type EstimateResult = { ok: true; estimate: MealEstimate } | { ok: false; reason: AiErrorKind | 'invalid'; status?: number; detail?: string };

const SYSTEM =
  'Estime les calories d\'un repas décrit en français. Réponds UNIQUEMENT par un JSON de la forme ' +
  '{"kcalMin":<entier>,"kcalMax":<entier>} (fourchette réaliste), sans aucun commentaire ni jugement.';

export function parseEstimate(raw: string): MealEstimate | null {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const o = JSON.parse(m[0]);
    const toInt = (v: unknown) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Math.round(Number(v)) : NaN);
    const kcalMin = toInt(o?.kcalMin), kcalMax = toInt(o?.kcalMax);
    if (!Number.isInteger(kcalMin) || !Number.isInteger(kcalMax)) return null;
    if (kcalMin <= 0 || kcalMin > kcalMax || kcalMax > 6000) return null;
    return { kcalMin, kcalMax };
  } catch {
    return null;
  }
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
    const raw = await deps.ask({ model: MODEL_LIGHT, system: SYSTEM, messages: [{ role: 'user', content: text }], maxTokens: 400 });
    const estimate = parseEstimate(raw);
    return estimate ? { ok: true, estimate } : { ok: false, reason: 'invalid' };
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
  if (when.eatenAt) meal.eatenAt = when.eatenAt;
  if (extras.recipeId) meal.recipeId = extras.recipeId;
  if (extras.mood && (MOODS as readonly string[]).includes(extras.mood)) meal.mood = extras.mood;
  const ctx = extras.context?.trim().slice(0, 140);
  if (ctx) meal.context = ctx;
  await deps.db.addMeal(meal);
  return meal;
}
