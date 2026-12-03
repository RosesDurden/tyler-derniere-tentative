import { formatClock, remainingSeconds, REST_CHOICES } from './rest';

describe('formatClock', () => {
  it.each([[90, '1:30'], [60, '1:00'], [59, '0:59'], [5, '0:05'], [0, '0:00'], [180, '3:00']])('%i s → %s', (s, t) => expect(formatClock(s)).toBe(t));
  it('ne descend jamais sous zéro', () => expect(formatClock(-3)).toBe('0:00'));
});

describe('remainingSeconds', () => {
  it('arrondit au-dessus et vaut zéro une fois fini', () => {
    expect(remainingSeconds(10_000, 9_000)).toBe(1);
    expect(remainingSeconds(10_000, 9_400)).toBe(1);
    expect(remainingSeconds(10_000, 10_000)).toBe(0);
    expect(remainingSeconds(10_000, 12_000)).toBe(0);
  });
});

describe('REST_CHOICES', () => {
  it('quatre durées usuelles, 90 s au milieu', () => expect(REST_CHOICES).toEqual([60, 90, 120, 180]));
});
