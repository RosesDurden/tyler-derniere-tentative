import { makeTestDeps } from '../../testing/helpers';
import { XpEvent } from '../types';
import { awardForSet, awardForWin, awardForMeal, totalXp, levelFor, POINTS, DAILY_CAP, LEVELS } from './xp';

const ev = (id: string, dayKey: string, points: number, kind: XpEvent['kind'] = 'set'): XpEvent =>
  ({ id, dayKey, createdAt: dayKey + 'T18:00:00.000Z', kind, points });

describe('awardForSet', () => {
  it('première série du jour : la série (+5) et la séance (+20)', async () => {
    const deps = await makeTestDeps();
    expect(await awardForSet(deps)).toBe(POINTS.set + POINTS.session);
    expect((await deps.db.listXp('2026-12-01', '2026-12-01')).map(e => e.kind).sort()).toEqual(['session', 'set']);
  });
  it('les séries suivantes du jour : +5 seulement', async () => {
    const deps = await makeTestDeps();
    await awardForSet(deps);
    expect(await awardForSet(deps)).toBe(POINTS.set);
  });
  it("le plafond du jour s'applique, sans rien retirer", async () => {
    const deps = await makeTestDeps();
    await deps.db.addXp(ev('x', '2026-12-01', DAILY_CAP - 2, 'session'));
    expect(await awardForSet(deps)).toBe(2);
    expect(await awardForSet(deps)).toBe(0);
    expect(totalXp(await deps.db.listXp('0000-01-01', '9999-12-31'))).toBe(DAILY_CAP);
  });
  it('un autre jour repart de zéro', async () => {
    const deps = await makeTestDeps();
    await deps.db.addXp(ev('x', '2026-11-30', DAILY_CAP, 'session'));
    expect(await awardForSet(deps)).toBe(POINTS.set + POINTS.session);
  });
  it('la journée suit la règle de 4 h', async () => {
    const deps = await makeTestDeps(undefined, new Date(2026, 11, 2, 1, 0));
    await awardForSet(deps);
    expect((await deps.db.listXp('2026-12-01', '2026-12-01')).length).toBe(2);
  });
});

describe('awardForWin', () => {
  it('+15 pour une chose notée, dans la limite du plafond', async () => {
    const deps = await makeTestDeps();
    expect(await awardForWin(deps)).toBe(POINTS.win);
    await deps.db.addXp(ev('x', '2026-12-01', DAILY_CAP - POINTS.win - 3));
    expect(await awardForWin(deps)).toBe(3);
  });
});

describe('totalXp', () => {
  it('somme de tous les jours ; ne baisse jamais (le journal ne contient que des gains)', () => {
    expect(totalXp([ev('a', 'd1', 25), ev('b', 'd2', 5)])).toBe(30);
    expect(totalXp([])).toBe(0);
  });
});

describe('levelFor', () => {
  it('niveau 1 au départ, barre à zéro', () => {
    const l = levelFor(0);
    expect([l.level, l.name, l.progress]).toEqual([1, LEVELS[0].name, 0]);
  });
  it('passe au niveau suivant au seuil exact', () => {
    expect(levelFor(LEVELS[1].from - 1).level).toBe(1);
    expect(levelFor(LEVELS[1].from).level).toBe(2);
  });
  it('progression entre deux niveaux', () => {
    const mid = (LEVELS[1].from + LEVELS[2].from) / 2;
    expect(levelFor(mid).progress).toBeCloseTo(0.5, 2);
  });
  it('dernier niveau : barre pleine, pas de « niveau suivant »', () => {
    const last = levelFor(LEVELS[LEVELS.length - 1].from + 10_000);
    expect([last.level, last.progress]).toEqual([LEVELS.length, 1]);
  });
  it('les noms sont neutres et ne parlent ni de corps ni de série', () => {
    for (const l of LEVELS) expect(l.name).not.toMatch(/corps|poids|physique|série|streak|musclé|fort|gros|maigre/i);
  });
});

describe('awardForMeal', () => {
  it('noter un repas : +10, trois fois par jour au plus, sans rien dire du contenu', async () => {
    const deps = await makeTestDeps();
    expect(await awardForMeal(deps)).toBe(POINTS.meal);
    expect(await awardForMeal(deps)).toBe(POINTS.meal);
    expect(await awardForMeal(deps)).toBe(POINTS.meal);
    expect(await awardForMeal(deps)).toBe(0);
    expect((await deps.db.listXp('2026-12-01', '2026-12-01')).every(e => e.kind === 'meal')).toBe(true);
  });
  it('respecte le plafond du jour', async () => {
    const deps = await makeTestDeps();
    await deps.db.addXp(ev('x', '2026-12-01', DAILY_CAP - 4, 'session'));
    expect(await awardForMeal(deps)).toBe(4);
  });
});
