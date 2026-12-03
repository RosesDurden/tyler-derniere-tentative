import { makeTestDeps } from '../../testing/helpers';
import { WorkoutSet } from '../types';
import { parseSetInput, saveSet, groupByExercise, lastTime, pastSessions, formatSet, exerciseNames } from './sets';

const s = (id: string, dayKey: string, exercise: string, reps: number, weightKg: number | null, at = '18:00'): WorkoutSet =>
  ({ id, dayKey, createdAt: `${dayKey}T${at}:00.000Z`, exercise, reps, weightKg });

describe('parseSetInput', () => {
  it('accepte exercice, répétitions et charge (virgule ou point)', () => {
    expect(parseSetInput(' Squat ', '8', '42,5')).toEqual({ exercise: 'Squat', reps: 8, weightKg: 42.5 });
    expect(parseSetInput('Squat', '8', '40.25')).toEqual({ exercise: 'Squat', reps: 8, weightKg: 40.25 });
  });
  it('la charge est facultative (vide ou 0 = sans charge)', () => {
    expect(parseSetInput('Pompes', '12', '')!.weightKg).toBeNull();
    expect(parseSetInput('Pompes', '12', '0')!.weightKg).toBeNull();
  });
  it.each([
    ['', '8', '40'], ['   ', '8', '40'], ['Squat', '', '40'], ['Squat', '0', '40'], ['Squat', '1000', '40'],
    ['Squat', '8.5', '40'], ['Squat', 'huit', '40'], ['Squat', '8', 'lourd'], ['Squat', '8', '-5'], ['Squat', '8', '1001'],
    ['x'.repeat(61), '8', '40'],
  ])('refuse %j / %j / %j', (e, r, w) => expect(parseSetInput(e, r, w)).toBeNull());
});

describe('saveSet', () => {
  it('enregistre la série au jour courant (journée de 4 h)', async () => {
    const deps = await makeTestDeps(undefined, new Date(2026, 11, 2, 2, 0)); // 02 h : encore le 1er
    const saved = await saveSet(deps, { exercise: 'Squat', reps: 8, weightKg: 40 });
    expect(saved.dayKey).toBe('2026-12-01');
    expect(await deps.db.listSets('2026-12-01', '2026-12-01')).toEqual([saved]);
  });
});

describe('groupByExercise', () => {
  it("regroupe sans tenir compte de la casse, dans l'ordre de première apparition", () => {
    const g = groupByExercise([s('1', 'd', 'Squat', 8, 40), s('2', 'd', 'Tractions', 5, null), s('3', 'd', 'squat', 8, 42.5)]);
    expect(g.map(x => x.exercise)).toEqual(['Squat', 'Tractions']);
    expect(g[0].sets.map(x => x.id)).toEqual(['1', '3']);
  });
});

describe('lastTime', () => {
  const all = [
    s('a', '2026-11-20', 'Squat', 8, 35), s('b', '2026-11-27', 'Squat', 8, 40), s('c', '2026-11-27', 'squat', 6, 42.5, '18:10'),
    s('d', '2026-11-27', 'Tractions', 5, null), s('e', '2026-12-01', 'Squat', 10, 45),
  ];
  it("renvoie les séries du dernier jour passé où l'exercice a été fait, sans compter aujourd'hui", () => {
    expect(lastTime(all, 'Squat', '2026-12-01')!.map(x => x.id)).toEqual(['b', 'c']);
    expect(lastTime(all, ' SQUAT ', '2026-12-01')!.map(x => x.id)).toEqual(['b', 'c']);
  });
  it("renvoie null pour un exercice jamais fait avant aujourd'hui", () => {
    expect(lastTime(all, 'Rowing', '2026-12-01')).toBeNull();
    expect(lastTime([s('e', '2026-12-01', 'Squat', 10, 45)], 'Squat', '2026-12-01')).toBeNull();
  });
});

describe('pastSessions', () => {
  it("liste les jours passés, du plus récent au plus ancien, avec les noms d'exercices sans doublon", () => {
    const all = [s('a', '2026-11-27', 'Squat', 8, 40), s('b', '2026-11-27', 'squat', 8, 40), s('c', '2026-11-27', 'Tractions', 5, null),
      s('d', '2026-11-20', 'Rowing', 10, 30), s('e', '2026-12-01', 'Squat', 10, 45)];
    expect(pastSessions(all, '2026-12-01')).toEqual([
      { dayKey: '2026-11-27', exercises: ['Squat', 'Tractions'] },
      { dayKey: '2026-11-20', exercises: ['Rowing'] },
    ]);
  });
});

describe('formatSet', () => {
  it('format sobre, virgule décimale', () => {
    expect(formatSet(s('1', 'd', 'x', 8, 40))).toBe('8 × 40 kg');
    expect(formatSet(s('1', 'd', 'x', 8, 42.5))).toBe('8 × 42,5 kg');
    expect(formatSet(s('1', 'd', 'x', 12, null))).toBe('12 répétitions');
    expect(formatSet(s('1', 'd', 'x', 1, null))).toBe('1 répétition');
  });
});

describe('exerciseNames', () => {
  it('noms distincts (sans tenir compte de la casse), triés', () => {
    expect(exerciseNames([s('1', 'd', 'Tractions', 5, null), s('2', 'd', 'squat', 8, 40), s('3', 'd', 'Squat', 8, 40)])).toEqual(['squat', 'Tractions']);
  });
});
