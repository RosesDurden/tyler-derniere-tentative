import { summarizeWeek, formatRange } from './week';
import { Meal } from '../types';

const meal = (id: string, dayKey: string, min: number | null, max: number | null): Meal =>
  ({ id, dayKey, createdAt: dayKey + 'T12:00:00.000Z', text: id, kcalMin: min, kcalMax: max });

describe('week', () => {
  it('formatRange arrondit à 50 avec une espace simple', () => {
    expect(formatRange(1812, 2087)).toBe('environ 1 800 – 2 100 kcal');
    expect(formatRange(480, 520)).toBe('environ 500 kcal');
  });
  it('la moyenne porte sur les jours notés seulement', () => {
    const meals = [
      meal('a', '2026-11-30', 900, 1000), meal('b', '2026-11-30', 900, 1000),   // lundi 1800–2000
      meal('c', '2026-12-02', 1000, 1100), meal('d', '2026-12-02', 1000, 1100), // mercredi 2000–2200
    ];
    const s = summarizeWeek(meals, '2026-11-30')!;
    expect(s.daysCounted).toBe(2);
    expect(s.avgMin).toBe(1900);
    expect(s.avgMax).toBe(2100);
    expect(s.byDay).toEqual([
      { dayKey: '2026-11-30', kcalMin: 1800, kcalMax: 2000 },
      { dayKey: '2026-12-02', kcalMin: 2000, kcalMax: 2200 },
    ]);
  });
  it("les repas sans chiffres sont ignorés, et null s'il ne reste rien", () => {
    expect(summarizeWeek([], '2026-11-30')).toBeNull();
    expect(summarizeWeek([meal('x', '2026-12-01', null, null)], '2026-11-30')).toBeNull();
  });
  it('un jour avec seulement des repas sans chiffres ne tire pas la moyenne vers le bas', () => {
    const s = summarizeWeek([meal('a', '2026-11-30', 1800, 2000), meal('b', '2026-12-01', null, null)], '2026-11-30')!;
    expect(s.daysCounted).toBe(1);
    expect(s.avgMin).toBe(1800);
  });
  it('ignore les repas hors de la semaine', () => {
    expect(summarizeWeek([meal('a', '2026-12-07', 1800, 2000)], '2026-11-30')).toBeNull();
    expect(summarizeWeek([meal('a', '2026-11-29', 1800, 2000)], '2026-11-30')).toBeNull();
  });
});
