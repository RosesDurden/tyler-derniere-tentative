import { CategoryId, Recipe, recipesFor } from '../recipes';
import { generateRecipe } from '../recipes-gen';

export const DAY_NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as const;
export interface DayPrefs { telework: boolean; gym: boolean }
export type DayType = 'teletravail' | 'bureau' | 'libre';
/** Un repas (avec un plat à proposer) ou un repère de la journée (travail, muscu). */
export interface Entry { id: string; time: string; label: string; category?: CategoryId; main?: boolean }

export function dayType(dow: number, p: DayPrefs): DayType {
  if (p.telework) return 'teletravail';
  return dow >= 5 ? 'libre' : 'bureau';
}

/** Le déroulé d'une journée selon télétravail / bureau / week-end et salle ; heures indicatives. */
export function timeline(dow: number, p: DayPrefs): Entry[] {
  const t = dayType(dow, p);
  const meal = (id: string, time: string, label: string, category: CategoryId, main = false): Entry => ({ id, time, label, category, main });
  const info = (id: string, time: string, label: string): Entry => ({ id, time, label });
  if (t === 'teletravail') {
    return [
      meal('pdj', '08:00', 'Petit déjeuner', 'petit-dejeuner'),
      info('travail-1', '08:30', 'Travail jusqu\'à midi (pas de collation le matin)'),
      meal('dej', '12:30', 'Déjeuner', 'dejeuner', true),
      meal('dessert', '13:15', 'Dessert', 'dessert'),
      info('travail-2', '14:00', 'Travail jusqu\'à 17 h 30 – 18 h'),
      ...(p.gym
        ? [meal('avant-sport', '17:00', 'Avant le sport', 'avant-sport'), info('muscu', '18:00', 'Musculation')]
        : [meal('collation-aprem', '16:00', 'Petite collation si tu as faim', 'collation')]),
      meal('diner', p.gym ? '19:45' : '19:30', 'Dîner', 'diner', true),
    ];
  }
  if (t === 'bureau') {
    return [
      info('lever', '05:00', 'Lever'),
      meal('pdj', '05:15', 'Petit déjeuner', 'petit-dejeuner'),
      meal('collation-matin', '10:00', 'Collation', 'collation'),
      ...(p.gym
        ? [meal('avant-sport', '11:45', 'Avant le sport', 'avant-sport'), info('muscu', '12:30', 'Musculation'), meal('dej', '14:00', 'Déjeuner', 'dejeuner', true)]
        : [meal('dej', '12:30', 'Déjeuner', 'dejeuner', true)]),
      meal('collation-aprem', '16:00', 'Collation', 'collation'),
      meal('diner', '19:00', 'Dîner', 'diner', true),
    ];
  }
  return [
    meal('pdj', '09:00', 'Petit déjeuner', 'petit-dejeuner'),
    ...(p.gym ? [meal('avant-sport', '10:30', 'Avant le sport', 'avant-sport'), info('muscu', '11:30', 'Musculation')] : []),
    meal('dej', p.gym ? '13:30' : '13:00', 'Déjeuner', 'dejeuner', true),
    meal('collation-aprem', '16:30', 'Collation', 'collation'),
    meal('diner', '19:30', 'Dîner', 'diner', true),
  ];
}

const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1_000_003; return h; };
const hasEgg = (r: Recipe) => /œuf|oeuf/i.test(r.title + ' ' + r.items.map(i => i.id + ' ' + i.name).join(' '));
/** Repas principaux : un vrai repas (protéines et féculents), jamais un en-cas. */
const isSubstantial = (r: Recipe) => /protéines/i.test(r.contains) && /glucides/i.test(r.contains);

/** Plan : végétarien, sans œuf ni poisson, repas principaux complets. Déterministe pour (semaine, jour, repas, décalage). */
export function candidate(weekStart: string, dow: number, e: Entry, k: number): Recipe {
  const base = hash(`${weekStart}|${dow}|${e.id}`);
  const hand = recipesFor(e.category!);
  return k % 3 === 2 && hand.length ? hand[(base + k) % hand.length] : generateRecipe(e.category!, (base + k * 7919) % 900_000);
}
const acceptable = (r: Recipe, e: Entry) => !hasEgg(r) && (!e.main || isSubstantial(r));

export interface WeekState { days: DayPrefs[]; offsets: Record<string, number>; eaten: Record<string, string>; shopPortions: number; shopChecked: string[] }
export const emptyWeek = (): WeekState => ({ days: DAY_NAMES.map(() => ({ telework: false, gym: false })), offsets: {}, eaten: {}, shopPortions: 2, shopChecked: [] });
export const cellKey = (dow: number, id: string) => `${dow}:${id}`;

/** Les plats de la semaine : pas de répétition d'un même plat dans la semaine. */
export function buildWeek(weekStart: string, st: WeekState): { dow: number; entry: Entry; recipe: Recipe | null }[][] {
  const used = new Set<string>();
  return st.days.map((prefs, dow) => timeline(dow, prefs).map(entry => {
    if (!entry.category) return { dow, entry, recipe: null };
    const skip = st.offsets[cellKey(dow, entry.id)] ?? 0;
    let found: Recipe | null = null, seen = 0;
    for (let k = 0; k < 400 && !found; k++) {
      const r = candidate(weekStart, dow, entry, k);
      if (!acceptable(r, entry) || used.has(r.id)) continue;
      if (seen++ === skip) found = r;
    }
    if (!found) found = candidate(weekStart, dow, entry, 0);
    used.add(found.id);
    return { dow, entry, recipe: found };
  }));
}
