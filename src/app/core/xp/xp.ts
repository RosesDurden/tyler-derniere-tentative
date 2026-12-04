import { Deps } from '../deps';
import { dayKey } from '../dates';
import { XpEvent } from '../types';

/** L'XP récompense des gestes, jamais des résultats : ni charges, ni corps, ni quantités mangées (noter un repas compte pareil avec ou sans chiffres). Elle ne baisse jamais. */
export const POINTS = { set: 5, session: 20, win: 15, meal: 10 } as const;
/** Plafond quotidien : ni entraînement à outrance, ni notes compulsives. */
/** Au plus 3 repas par jour rapportent de l'XP : ni course à la saisie, ni pression à manger. */
export const MEALS_PER_DAY = 3;
export const DAILY_CAP = 60;

/** Ce qui rapporte de l'XP, en clair (affiché sur l'accueil). Des gestes, jamais des résultats. */
export type QuestKey = 'win' | 'pick' | 'note' | 'set' | 'session';
export const XP_RULES: readonly { key: QuestKey; label: string; points: number; note?: string }[] = [
  { key: 'win', label: 'Noter quelque chose qui va bien (Ce qui va bien)', points: POINTS.win },
  { key: 'pick', label: 'Choisir un repas dans la liste (Recettes, Une journée)', points: POINTS.meal, note: 'compte comme un repas noté' },
  { key: 'note', label: 'Noter un repas', points: POINTS.meal, note: `les ${MEALS_PER_DAY} premiers du jour, avec ou sans chiffres` },
  { key: 'set', label: 'Noter une série de muscu', points: POINTS.set },
  { key: 'session', label: 'Première série du jour (une séance)', points: POINTS.session },
];

/** Quêtes du jour : ce qui est déjà accompli aujourd'hui (affiché barré). Les repas comptent jusqu'à MEALS_PER_DAY ; tout est accompli une fois le plafond du jour atteint. */
export function questsDone(todayEvents: XpEvent[]): Record<QuestKey, { done: boolean; progress?: string }> {
  const capped = totalXp(todayEvents) >= DAILY_CAP;
  const meals = todayEvents.filter(e => e.kind === 'meal').length;
  const mealsDone = meals >= MEALS_PER_DAY || capped;
  const mealProgress = `${Math.min(meals, MEALS_PER_DAY)}/${MEALS_PER_DAY}`;
  return {
    win: { done: capped || todayEvents.some(e => e.kind === 'win') },
    pick: { done: mealsDone, progress: mealProgress },
    note: { done: mealsDone, progress: mealProgress },
    set: { done: capped },
    session: { done: capped || todayEvents.some(e => e.kind === 'session') },
  };
}

export const LEVELS: readonly { from: number; name: string }[] = [
  { from: 0, name: 'Premier pas' },
  { from: 100, name: 'En route' },
  { from: 250, name: 'Sur la lancée' },
  { from: 500, name: 'Solide' },
  { from: 850, name: 'Bien ancré' },
  { from: 1300, name: 'Inébranlable' },
  { from: 1900, name: 'Cime' },
];

export const totalXp = (events: XpEvent[]) => events.reduce((s, e) => s + e.points, 0);

export function levelFor(total: number): { level: number; name: string; progress: number } {
  let i = 0;
  while (i + 1 < LEVELS.length && total >= LEVELS[i + 1].from) i++;
  const next = LEVELS[i + 1];
  const progress = next ? Math.min(1, Math.max(0, (total - LEVELS[i].from) / (next.from - LEVELS[i].from))) : 1;
  return { level: i + 1, name: LEVELS[i].name, progress };
}

async function grant(deps: Deps, wanted: { kind: XpEvent['kind']; points: number }[]): Promise<number> {
  const now = deps.now();
  const key = dayKey(now);
  const today = await deps.db.listXp(key, key);
  let remaining = DAILY_CAP - totalXp(today);
  let gained = 0;
  for (const w of wanted) {
    const points = Math.min(w.points, remaining);
    if (points <= 0) continue;
    await deps.db.addXp({ id: deps.newId(), dayKey: key, createdAt: now.toISOString(), kind: w.kind, points });
    remaining -= points;
    gained += points;
  }
  return gained;
}

/** Une série notée (+5) ; la première du jour compte aussi comme une séance (+20). Renvoie l'XP gagnée. */
export async function awardForSet(deps: Deps): Promise<number> {
  const key = dayKey(deps.now());
  const hasSession = (await deps.db.listXp(key, key)).some(e => e.kind === 'session');
  return grant(deps, [{ kind: 'set', points: POINTS.set }, ...(hasSession ? [] : [{ kind: 'session' as const, points: POINTS.session }])]);
}

export const awardForWin = (deps: Deps) => grant(deps, [{ kind: 'win', points: POINTS.win }]);

export async function awardForMeal(deps: Deps): Promise<number> {
  const key = dayKey(deps.now());
  const done = (await deps.db.listXp(key, key)).filter(e => e.kind === 'meal').length;
  return done >= MEALS_PER_DAY ? 0 : grant(deps, [{ kind: 'meal', points: POINTS.meal }]);
}
