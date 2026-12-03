import { addForgotten, moveMeal, recentDays } from './days';
import { makeTestDeps } from '../../testing/helpers';
import { Meal } from '../types';

const meal = (over: Partial<Meal> = {}): Meal => ({ id: 'm', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'riz', kcalMin: null, kcalMax: null, ...over });
// makeTestDeps : « maintenant » = 2026-12-01 22:00

describe('recentDays', () => {
  it("7 jours, aujourd'hui d'abord, libellés en français", async () => {
    const d = recentDays(new Date(2026, 11, 1, 22, 0));
    expect(d.length).toBe(7);
    expect(d[0]).toEqual({ key: '2026-12-01', label: "Aujourd'hui" });
    expect(d[1]).toEqual({ key: '2026-11-30', label: 'Hier' });
    expect(d[2].label).toBe('dimanche 29 novembre');
    expect(d[6].key).toBe('2026-11-25');
  });
  it("avant 4 h, « aujourd'hui » est encore la veille", () => {
    expect(recentDays(new Date(2026, 11, 1, 3, 30))[0].key).toBe('2026-11-30');
  });
});

describe('moveMeal', () => {
  it("change le jour, marque « après coup », retire l'heure corrigée", async () => {
    const deps = await makeTestDeps();
    const m = meal({ eatenAt: '2026-12-01T19:00:00.000Z' });
    await deps.db.addMeal(m);
    expect(await moveMeal(deps, m, '2026-11-29')).toBe(true);
    const [moved] = await deps.db.listMeals('2026-11-29', '2026-11-29');
    expect(moved).toMatchObject({ id: 'm', dayKey: '2026-11-29', late: true });
    expect(moved.eatenAt).toBeUndefined();
    expect(await deps.db.listMeals('2026-12-01', '2026-12-01')).toEqual([]);
  });
  it("refuse le même jour, un jour futur ou trop ancien : rien ne change", async () => {
    const deps = await makeTestDeps();
    const m = meal();
    await deps.db.addMeal(m);
    for (const d of ['2026-12-01', '2026-12-02', '2026-11-01']) expect(await moveMeal(deps, m, d)).toBe(false);
    expect((await deps.db.listMeals('2026-12-01', '2026-12-01'))[0].late).toBeUndefined();
  });
});

describe('addForgotten', () => {
  it("note un oubli sur un jour passé : sans heure, sans chiffres, après coup", async () => {
    const deps = await makeTestDeps();
    const r = await addForgotten(deps, '2026-11-29', '  un yaourt ');
    expect(r).toMatchObject({ text: 'un yaourt', dayKey: '2026-11-29', late: true, kcalMin: null });
    expect((await deps.db.listMeals('2026-11-29', '2026-11-29')).length).toBe(1);
  });
  it("texte vide ou jour hors fenêtre : rien n'est écrit ; sur aujourd'hui, c'est un repas normal", async () => {
    const deps = await makeTestDeps();
    expect(await addForgotten(deps, '2026-11-29', '   ')).toBeNull();
    expect(await addForgotten(deps, '2026-11-01', 'x')).toBeNull();
    expect(await addForgotten(deps, '2026-12-02', 'x')).toBeNull();
    const t = await addForgotten(deps, '2026-12-01', 'pomme');
    expect(t!.late).toBeUndefined();
  });
});
