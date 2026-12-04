import { DEFAULT_TARGETS, dayTotals, parseTargets, positionOf } from './totals';
import { describeForEstimate, estimateAndStore, parseEstimate, saveMeal } from './estimate';
import { validateBackup } from '../db';
import { makeTestDeps } from '../../testing/helpers';
import { Meal } from '../types';

const meal = (o: Partial<Meal>): Meal => ({ id: Math.random() + '', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00Z', text: 'x', kcalMin: null, kcalMax: null, ...o });

describe('repères et totaux', () => {
  it('repères par défaut : 2000–2300 kcal, 200–220 g de glucides', () => {
    expect(DEFAULT_TARGETS.kcal).toEqual({ min: 2000, max: 2300 });
    expect(DEFAULT_TARGETS.carbs).toEqual({ min: 200, max: 220 });
  });
  it('dayTotals : somme des fourchettes et des macros, repas sans chiffres comptés à part', () => {
    const t = dayTotals([meal({ kcalMin: 400, kcalMax: 500, macros: { protein: 20, carbs: 60, fat: 10 } }), meal({ kcalMin: 600, kcalMax: 700, macros: { protein: 30, carbs: 80, fat: 20 } }), meal({})]);
    expect(t).toMatchObject({ kcal: { min: 1000, max: 1200 }, carbs: 140, protein: 50, fat: 30, counted: 2, uncounted: 1, hasMacros: true });
  });
  it('positionOf', () => {
    expect([1500, 2100, 2500].map(v => positionOf(v, DEFAULT_TARGETS.kcal))).toEqual(['sous', 'dans', 'au-dessus']);
  });
  it('parseTargets valide les saisies', () => {
    const ok = { kcal: { min: '2000', max: '2300' }, carbs: { min: '200', max: '220' }, protein: { min: '100', max: '130' }, fat: { min: '70', max: '90' } };
    expect(parseTargets(ok)!.kcal).toEqual({ min: 2000, max: 2300 });
    expect(parseTargets({ ...ok, carbs: { min: '230', max: '220' } })).toBeNull();
    expect(parseTargets({ ...ok, fat: { min: '', max: '90' } })).toBeNull();
    expect(parseTargets({ ...ok, kcal: { min: 'a', max: '2' } })).toBeNull();
  });
  it('parseEstimate lit les macros quand elles sont là, sinon seulement les kcal', () => {
    expect(parseEstimate('{"kcalMin":500,"kcalMax":600,"proteines":25,"glucides":70,"lipides":15}')!.macros).toEqual({ protein: 25, carbs: 70, fat: 15 });
    expect(parseEstimate('{"kcalMin":500,"kcalMax":600}')!.macros).toBeUndefined();
  });
  it('sauvegarde : macros et repères validés', () => {
    const base = { version: 1, exportedAt: 'x', reminderTime: null, voice: 'batman', messages: [], memory: null };
    expect(() => validateBackup({ ...base, meals: [meal({ kcalMin: 1, kcalMax: 2, macros: { protein: 1, carbs: 2, fat: 3 } })], targets: DEFAULT_TARGETS })).not.toThrow();
    expect(() => validateBackup({ ...base, meals: [meal({ macros: { protein: -1, carbs: 2, fat: 3 } })] })).toThrow();
    expect(() => validateBackup({ ...base, meals: [], targets: { kcal: { min: 5, max: 1 } } })).toThrow();
  });
  it('un repas de recette est estimé avec les quantités d\'une portion et le résultat est enregistré', async () => {
    const deps = await makeTestDeps();
    const m = await saveMeal(deps, 'Porridge banane-cannelle (1 portion)', null, { recipeId: 'porridge' });
    expect(describeForEstimate(m)).toMatch(/1 portion : \d+ g de flocons/);
    deps.ask.mockImplementation(async () => '{"kcalMin":400,"kcalMax":500,"proteines":15,"glucides":70,"lipides":10}');
    expect(await estimateAndStore(deps, m)).toBe(true);
    const [s] = await deps.db.listMeals('2026-12-01', '2026-12-01');
    expect(s).toMatchObject({ kcalMin: 400, kcalMax: 500, macros: { protein: 15, carbs: 70, fat: 10 } });
    deps.ask.mockImplementation(async () => 'bla');
    expect(await estimateAndStore(deps, s)).toBe(false);
  });
});

import { macrosText } from './totals';
describe('macrosText', () => {
  it('détail des macros en clair', () => expect(macrosText({ carbs: 70.4, protein: 25, fat: 14.6 })).toBe('glucides 70 g · protéines 25 g · lipides 15 g'));
});
