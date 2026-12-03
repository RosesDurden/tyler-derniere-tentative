import { Recipe, recipesFor, CategoryId } from './recipes';

export type SlotId = 'petit-dejeuner' | 'collation-matin' | 'avant-sport' | 'dejeuner' | 'collation-aprem' | 'diner' | 'dessert';
export interface PlanSlot { slot: SlotId; label: string; recipe: Recipe | null; note?: string }

/** Sortie : on ne touche à rien d'autre dans la journée. Jamais de « compensation ». */
export const SORTIE_NOTE = "Tu sors ce soir : mange comme d'habitude pendant la journée, tous tes repas. Profite, et pense à boire de l'eau entre les verres.";

const SLOTS: { id: SlotId; label: string; category: CategoryId }[] = [
  { id: 'petit-dejeuner', label: 'Petit déjeuner', category: 'petit-dejeuner' },
  { id: 'collation-matin', label: 'Collation du matin', category: 'collation' },
  { id: 'avant-sport', label: 'Avant le sport', category: 'avant-sport' },
  { id: 'dejeuner', label: 'Déjeuner', category: 'dejeuner' },
  { id: 'collation-aprem', label: "Collation de l'après-midi", category: 'collation' },
  { id: 'diner', label: 'Dîner', category: 'diner' },
  { id: 'dessert', label: 'Dessert', category: 'dessert' },
];

function hash(s: string): number { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100000; return h; }

/** Une journée d'idées, stable dans la journée ; aucun total, aucune quantité à atteindre. */
export function planFor(today: string, offset: number, opts: { sport: boolean; sortie: boolean }): PlanSlot[] {
  const out: PlanSlot[] = [];
  let morningSnack: string | null = null;
  for (const s of SLOTS) {
    if (s.id === 'avant-sport' && !opts.sport) continue;
    if (s.id === 'dessert' && opts.sortie) continue;
    if (s.id === 'diner' && opts.sortie) { out.push({ slot: 'diner', label: s.label, recipe: null, note: SORTIE_NOTE }); continue; }
    let list = recipesFor(s.category);
    if (s.id === 'collation-aprem' && morningSnack) list = list.filter(r => r.id !== morningSnack);
    const recipe = list[(hash(today + s.id) + offset) % list.length];
    if (s.id === 'collation-matin') morningSnack = recipe.id;
    out.push({ slot: s.id, label: s.label, recipe });
  }
  return out;
}
