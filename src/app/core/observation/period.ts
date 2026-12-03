import { Deps } from '../deps';
import { addDaysKey, dayKey } from '../dates';
import { Settings } from '../types';

export const OBSERVATION_DAYS = 14;

export type ObsState =
  | { state: 'none' }
  | { state: 'active'; start: string; day: number; end: string }
  | { state: 'finished'; start: string; end: string };

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);

export function observationState(s: Settings, now: Date): ObsState {
  const start = s.observationStart;
  if (!start) return { state: 'none' };
  const planned = addDaysKey(start, OBSERVATION_DAYS - 1);
  const end = s.observationEnd ?? planned;
  const today = dayKey(now);
  if (s.observationEnd || today > planned) return { state: 'finished', start, end: s.observationEnd && s.observationEnd < planned ? s.observationEnd : planned };
  return { state: 'active', start, day: daysBetween(start, today) + 1, end: planned };
}

/** Une nouvelle période remplace la précédente (le bilan précédent reste exportable avant de relancer). */
export async function startObservation(deps: Deps): Promise<void> {
  await deps.db.saveSettings({ observationStart: dayKey(deps.now()), observationEnd: null });
}

export async function stopObservation(deps: Deps): Promise<void> {
  const s = await deps.db.getSettings();
  if (!s.observationStart) return;
  await deps.db.saveSettings({ observationEnd: dayKey(deps.now()) });
}
