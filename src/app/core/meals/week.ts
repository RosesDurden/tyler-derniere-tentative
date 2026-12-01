import { Meal } from '../types';

export interface WeekSummary {
  weekStartKey: string; avgMin: number; avgMax: number; daysCounted: number;
  byDay: { dayKey: string; kcalMin: number; kcalMax: number }[];
}

function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

/** La moyenne ne porte que sur les jours qui ont au moins un repas chiffré. */
export function summarizeWeek(meals: Meal[], weekStartKey: string): WeekSummary | null {
  const weekEnd = addDays(weekStartKey, 6);
  const days = new Map<string, { kcalMin: number; kcalMax: number }>();
  for (const m of meals) {
    if (m.kcalMin == null || m.kcalMax == null) continue;
    if (m.dayKey < weekStartKey || m.dayKey > weekEnd) continue;
    const cur = days.get(m.dayKey) ?? { kcalMin: 0, kcalMax: 0 };
    days.set(m.dayKey, { kcalMin: cur.kcalMin + m.kcalMin, kcalMax: cur.kcalMax + m.kcalMax });
  }
  if (days.size === 0) return null;
  const byDay = [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([dayKey, v]) => ({ dayKey, ...v }));
  const avg = (f: (x: { kcalMin: number; kcalMax: number }) => number) => Math.round(byDay.reduce((s, d) => s + f(d), 0) / byDay.length);
  return { weekStartKey, avgMin: avg(d => d.kcalMin), avgMax: avg(d => d.kcalMax), daysCounted: byDay.length, byDay };
}

const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const round50 = (n: number) => Math.round(n / 50) * 50;

export function formatRange(min: number, max: number): string {
  const a = round50(min), b = round50(max);
  return a === b ? `environ ${grouped(a)} kcal` : `environ ${grouped(a)} – ${grouped(b)} kcal`;
}
