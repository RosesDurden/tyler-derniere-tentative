import { dayKey, startOfWeekKey } from './dates';

describe('dates', () => {
  it('dayKey : la journée va de 04 h à 03 h 59', () => {
    expect(dayKey(new Date(2026, 11, 1, 23, 30))).toBe('2026-12-01');
    expect(dayKey(new Date(2026, 11, 2, 1, 15))).toBe('2026-12-01');
    expect(dayKey(new Date(2026, 11, 2, 3, 59))).toBe('2026-12-01');
    expect(dayKey(new Date(2026, 11, 2, 4, 0))).toBe('2026-12-02');
  });
  it('dayKey : passe correctement le changement de mois et d\'année', () => {
    expect(dayKey(new Date(2027, 0, 1, 2, 0))).toBe('2026-12-31');
  });
  it('startOfWeekKey : la semaine commence le lundi', () => {
    expect(startOfWeekKey(new Date(2026, 11, 2))).toBe('2026-11-30');
    expect(startOfWeekKey(new Date(2026, 10, 30, 12))).toBe('2026-11-30');
    expect(startOfWeekKey(new Date(2026, 11, 6, 20))).toBe('2026-11-30');
    expect(startOfWeekKey(new Date(2026, 11, 7, 2, 0))).toBe('2026-11-30'); // lundi 02 h = dimanche
    expect(startOfWeekKey(new Date(2026, 11, 7, 4, 0))).toBe('2026-12-07');
  });
});
