import { Deps } from '../deps';
import { addDaysKey, dayKey } from '../dates';
import { Meal } from '../types';
import { saveMeal, MealEstimate } from './estimate';

export const DAYS_SHOWN = 7;
export interface DayRef { key: string; label: string }

/** « Aujourd'hui », « Hier », puis « jeudi 3 décembre » : aujourd'hui d'abord, puis les 6 jours précédents. */
export function recentDays(now: Date): DayRef[] {
  const today = dayKey(now);
  const fmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return Array.from({ length: DAYS_SHOWN }, (_, i) => {
    const key = addDaysKey(today, -i);
    const label = i === 0 ? "Aujourd'hui" : i === 1 ? 'Hier' : fmt.format(new Date(key + 'T12:00:00Z'));
    return { key, label };
  });
}

const inWindow = (deps: Deps, day: string) => recentDays(deps.now()).some(d => d.key === day);

/** Déplace un repas vers un autre jour récent. L'heure d'origine n'a plus de sens : le repas est marqué « après coup ». */
export async function moveMeal(deps: Deps, meal: Meal, targetDay: string): Promise<boolean> {
  if (meal.dayKey === targetDay || !inWindow(deps, targetDay)) return false;
  const { eatenAt: _gone, ...rest } = meal;
  await deps.db.updateMeal({ ...rest, dayKey: targetDay, late: true });
  return true;
}

/** Ajoute un oubli à un jour récent, sans heure (aucun intervalle inventé) et sans XP. */
export async function addForgotten(deps: Deps, targetDay: string, text: string, kcal: MealEstimate | null = null): Promise<Meal | null> {
  if (!text.trim() || !inWindow(deps, targetDay)) return null;
  if (targetDay === dayKey(deps.now())) return saveMeal(deps, text, kcal);
  const meal: Meal = {
    id: deps.newId(), dayKey: targetDay, createdAt: deps.now().toISOString(), text: text.trim(),
    kcalMin: kcal?.kcalMin ?? null, kcalMax: kcal?.kcalMax ?? null, late: true,
  };
  await deps.db.addMeal(meal);
  return meal;
}
