import { Deps } from './deps';
import { AiError, AiErrorKind, MODEL_COACH, MODEL_LIGHT } from './ai/client';


export type Fail = { ok: false; reason: AiErrorKind | 'invalid'; status?: number; detail?: string };
const fail = (e: unknown): Fail => (e instanceof AiError ? { ok: false, reason: e.kind, status: e.status, detail: e.detail } : { ok: false, reason: 'invalid' });

const SEE =
  "Tu vois la photo d'un frigo, d'un cellier ou d'un placard de cuisine. Liste les aliments et ingrédients que tu reconnais, en français, " +
  'au plus 40, noms simples et génériques, sans quantité, sans jugement. Réponds UNIQUEMENT par un JSON {"aliments":["…","…"]}. Si tu ne reconnais rien, {"aliments":[]}.';

export function parseList(raw: string, key: string, max: number): string[] | null {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const a = JSON.parse(m[0])?.[key];
    if (!Array.isArray(a)) return null;
    return a.filter((x): x is string => typeof x === 'string').map(x => x.trim().slice(0, 60)).filter(Boolean).slice(0, max);
  } catch { return null; }
}

/** Fusionne sans doublons (sans tenir compte de la casse). */
export function mergeNames(...lists: string[][]): string[] {
  const seen = new Map<string, string>();
  for (const l of lists) for (const n of l) { const k = n.trim().toLowerCase(); if (k && !seen.has(k)) seen.set(k, n.trim()); }
  return [...seen.values()];
}

/** Chaque photo part avec sa seule requête et n'est jamais conservée. */
export async function identifyPantry(deps: Deps, jpegBase64: string): Promise<{ ok: true; foods: string[] } | Fail> {
  try {
    const raw = await deps.ask({
      model: MODEL_LIGHT, system: SEE, maxTokens: 800,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpegBase64 } },
        { type: 'text', text: 'Quels aliments vois-tu ?' },
      ] }],
    });
    const foods = parseList(raw, 'aliments', 40);
    return foods ? { ok: true, foods } : { ok: false, reason: 'invalid' };
  } catch (e) { return fail(e); }
}

export interface IdeaIngredient { name: string; qty: string }
export interface Idea { title: string; portions: number; minutes: number; ingredients: IdeaIngredient[]; equipment: string[]; steps: string[]; missing: string[] }

const SUGGEST =
  "Tu proposes des recettes végétariennes simples (œufs et produits laitiers possibles, ni viande ni poisson) à partir de ce qu'il y a à la maison, " +
  "pour 4 portions (2 personnes × 2 repas), à quelqu'un qui cuisine peu : chaque ingrédient avec sa quantité précise (grammes, ml, nombre de pièces, cuillères), " +
  "le matériel, et des étapes numérotables très concrètes (découpe, feu, durée, signe que c'est prêt). Utilise surtout les aliments disponibles ; " +
  "ce qui manque (peu) va dans « manque ». Jamais de calories, de régime, de poids, de « sain » ou de « léger », aucun jugement. " +
  'Réponds UNIQUEMENT par un JSON {"recettes":[{"titre":"…","portions":4,"minutes":30,"ingredients":[{"nom":"lentilles corail","quantite":"240 g"}],"materiel":["casserole"],"etapes":["…"],"manque":["…"]}]} avec 3 recettes.';

const BAD = /viande|poulet|b(œ|oe)uf|porc|jambon|lardon|bacon|saucisse|poisson|thon|saumon|crevette|anchois|dinde|canard|agneau|veau|chorizo|merguez|surimi|cabillaud|sardine|maquereau|calori|kcal|régime|minceur|détox|culpab|poids|maigr|tricher|craquer|interdit/i;
const str = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const strs = (v: unknown, n: number, len: number) => (Array.isArray(v) ? v.map(x => str(x, len)).filter(Boolean).slice(0, n) : []);

export function parseIdeas(raw: string): Idea[] | null {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  let rec: unknown;
  try { rec = JSON.parse(m[0])?.recettes; } catch { return null; }
  if (!Array.isArray(rec)) return null;
  const out: Idea[] = [];
  for (const r of rec.slice(0, 5)) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const ingredients = (Array.isArray(o['ingredients']) ? o['ingredients'] : []).flatMap((x): IdeaIngredient[] => {
      if (!x || typeof x !== 'object') return [];
      const name = str((x as Record<string, unknown>)['nom'], 80), qty = str((x as Record<string, unknown>)['quantite'], 40);
      return name ? [{ name, qty }] : [];
    }).slice(0, 25);
    const idea: Idea = { title: str(o['titre'], 120), portions: Math.min(12, Math.max(1, Math.round(Number(o['portions']) || 4))), minutes: Math.min(240, Math.max(1, Math.round(Number(o['minutes']) || 30))), ingredients,
      equipment: strs(o['materiel'], 12, 60), steps: strs(o['etapes'], 14, 400), missing: strs(o['manque'], 12, 60) };
    if (!idea.title || idea.ingredients.length < 2 || idea.steps.length < 2) continue;
    if (BAD.test(JSON.stringify(idea))) continue;
    out.push(idea);
  }
  return out;
}

export async function suggestIdeas(deps: Deps, pantry: string[]): Promise<{ ok: true; ideas: Idea[] } | Fail> {
  try {
    const raw = await deps.ask({
      model: MODEL_COACH, system: SUGGEST, maxTokens: 3500,
      messages: [{ role: 'user', content: `Aliments disponibles : ${pantry.join(', ')}.` }],
    });
    const ideas = parseIdeas(raw);
    return ideas && ideas.length ? { ok: true, ideas } : { ok: false, reason: 'invalid' };
  } catch (e) { return fail(e); }
}

const WISH =
  "Tu proposes UNE recette végétarienne simple (œufs et produits laitiers possibles, ni viande ni poisson) qui répond à la demande de la personne, " +
  "en utilisant les ingrédients qu'elle cite (tu peux ajouter le minimum nécessaire : liquide, assaisonnement…). Pour 4 portions, sauf si la demande précise un autre nombre. " +
  "La personne cuisine peu : chaque ingrédient avec sa quantité précise (grammes, ml, pièces, cuillères), le matériel, et des étapes très concrètes (découpe, feu, durée, signe que c'est prêt). " +
  "Jamais de calories, de régime, de poids, de « sain » ou de « léger », aucun jugement. " +
  'Réponds UNIQUEMENT par un JSON {"recettes":[{"titre":"…","portions":4,"minutes":10,"ingredients":[{"nom":"ananas","quantite":"400 g"}],"materiel":["blender"],"etapes":["…"],"manque":["…"]}]} avec une seule recette.';

/** Une recette à partir d'une demande libre : « un smoothie avec ananas et beurre de cacahuète ». */
export async function ideaFromWish(deps: Deps, wish: string): Promise<{ ok: true; ideas: Idea[] } | Fail> {
  const text = wish.trim().slice(0, 600);
  if (!text) return { ok: false, reason: 'invalid' };
  try {
    const raw = await deps.ask({ model: MODEL_COACH, system: WISH, maxTokens: 2000, messages: [{ role: 'user', content: text }] });
    const ideas = parseIdeas(raw)?.slice(0, 1);
    return ideas && ideas.length ? { ok: true, ideas } : { ok: false, reason: 'invalid' };
  } catch (e) { return fail(e); }
}

const KEY = 'compagnon.pantry';
export function loadPantry(): string[] {
  try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(a) ? mergeNames(a.filter((x): x is string => typeof x === 'string').slice(0, 80)) : []; } catch { return []; }
}
export function savePantry(names: string[]) { try { localStorage.setItem(KEY, JSON.stringify(mergeNames(names).slice(0, 80))); } catch { /* stockage indisponible */ } }

