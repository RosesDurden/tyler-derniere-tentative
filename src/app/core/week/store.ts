import { DAY_NAMES, DayPrefs, WeekState, emptyWeek } from './schedule';

const KEY = 'compagnon.semaine';
type All = Record<string, WeekState>;

const bool = (v: unknown) => v === true;
function clean(raw: unknown): WeekState {
  const w = emptyWeek();
  if (!raw || typeof raw !== 'object') return w;
  const o = raw as Record<string, unknown>;
  if (Array.isArray(o['days'])) w.days = DAY_NAMES.map((_, i): DayPrefs => { const d = (o['days'] as unknown[])[i] as Record<string, unknown> | undefined; return { telework: bool(d?.['telework']), gym: bool(d?.['gym']) }; });
  for (const [k, v] of Object.entries((o['offsets'] ?? {}) as Record<string, unknown>)) if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 10_000) w.offsets[k.slice(0, 40)] = v;
  for (const [k, v] of Object.entries((o['eaten'] ?? {}) as Record<string, unknown>)) if (typeof v === 'string') w.eaten[k.slice(0, 40)] = v.slice(0, 80);
  if (typeof o['shopPortions'] === 'number' && Number.isInteger(o['shopPortions']) && o['shopPortions'] >= 1 && o['shopPortions'] <= 8) w.shopPortions = o['shopPortions'];
  if (Array.isArray(o['shopChecked'])) w.shopChecked = o['shopChecked'].filter((x): x is string => typeof x === 'string').map(x => x.slice(0, 80)).slice(0, 200);
  return w;
}
function readAll(): All {
  try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return o && typeof o === 'object' ? (o as All) : {}; } catch { return {}; }
}
export const loadWeek = (weekStart: string): WeekState => clean(readAll()[weekStart]);
/** Garde les dernières semaines seulement. */
export function saveWeek(weekStart: string, st: WeekState) {
  const all = { ...readAll(), [weekStart]: st };
  const keep = Object.keys(all).sort().slice(-6);
  const out: All = {}; for (const k of keep) out[k] = all[k];
  try { localStorage.setItem(KEY, JSON.stringify(out)); } catch { /* stockage indisponible */ }
}
