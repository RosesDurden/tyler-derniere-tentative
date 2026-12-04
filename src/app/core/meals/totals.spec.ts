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
    expect(s.macros).toEqual({ protein: 15, carbs: 70, fat: 10 });
    expect(Math.round((s.kcalMin! + s.kcalMax!) / 2)).toBe(430); // 70 × 4 + 15 × 4 + 10 × 9
    localStorage.removeItem('compagnon.estimates');
    deps.ask.mockImplementation(async () => 'bla');
    expect(await estimateAndStore(deps, s)).toBe(false);
  });
});

import { macrosText } from './totals';
describe('macrosText', () => {
  it('détail des macros en clair', () => expect(macrosText({ carbs: 70.4, protein: 25, fat: 14.6 })).toBe('glucides 70 g · protéines 25 g · lipides 15 g'));
});

import { backfillMacros, kcalOfMacros, macrosForKcal, withKcalFromMacros } from './estimate';
describe('macros et kcal', () => {
  it('kcal = glucides × 4 + lipides × 9 + protéines × 4', () => expect(kcalOfMacros({ carbs: 70, protein: 25, fat: 15 })).toBe(515));
  it('une estimation est recalée sur ses macros, même largeur relative', () => {
    const e = withKcalFromMacros({ kcalMin: 400, kcalMax: 600, macros: { carbs: 70, protein: 25, fat: 15 } });
    expect(e.kcalMin).toBeLessThan(515); expect(e.kcalMax).toBeGreaterThan(515);
    expect(Math.round((e.kcalMin + e.kcalMax) / 2)).toBe(515);
    expect(parseEstimate('{"kcalMin":400,"kcalMax":600,"proteines":25,"glucides":70,"lipides":15}')).toMatchObject(e);
  });
  it('un chiffre exact est conservé : les macros s\'ajustent', () => {
    const m = macrosForKcal({ carbs: 70, protein: 25, fat: 15 }, 1030);
    expect(Math.abs(kcalOfMacros(m) - 1030)).toBeLessThan(25);
  });
  it('backfillMacros complète les repas incomplets, garde un chiffre exact, s\'arrête au premier échec', async () => {
    const deps = await makeTestDeps();
    await deps.db.addMeal(meal({ id: 'a', createdAt: '2026-12-01T10:00:00Z', text: 'riz', kcalMin: 400, kcalMax: 600 }));
    await deps.db.addMeal(meal({ id: 'b', createdAt: '2026-12-01T11:00:00Z', text: 'pomme', kcalMin: 100, kcalMax: 100 }));
    await deps.db.addMeal(meal({ id: 'c', createdAt: '2026-12-01T12:00:00Z', text: 'pâtes', kcalMin: null, kcalMax: null }));
    await deps.db.addMeal(meal({ id: 'd', text: 'déjà', kcalMin: 300, kcalMax: 300, macros: { carbs: 30, protein: 20, fat: 10 } }));
    deps.ask.mockImplementation(async () => '{"kcalMin":400,"kcalMax":600,"proteines":25,"glucides":70,"lipides":15}');
    expect(await backfillMacros(deps)).toBe(3);
    const by = Object.fromEntries((await deps.db.listMeals('0000-01-01', '9999-12-31')).map(m => [m.id, m]));
    expect(by['a'].macros).toEqual({ protein: 25, carbs: 70, fat: 15 });
    expect(by['b']).toMatchObject({ kcalMin: 100, kcalMax: 100 }); expect(by['b'].macros).toBeDefined();
    expect(by['c'].kcalMin).not.toBeNull();
    expect(by['d'].macros).toEqual({ carbs: 30, protein: 20, fat: 10 });
    deps.ask.mockImplementation(async () => { throw new (await import('../ai/client')).AiError('no-key'); });
    await deps.db.addMeal(meal({ id: 'e', text: 'x' }));
    expect(await backfillMacros(deps)).toBe(0);
  });
});

describe('parseEstimate : macros tolérantes', () => {
  const kcal = '"kcalMin":600,"kcalMax":800';
  it('clés accentuées ou anglaises', () => {
    expect(parseEstimate(`{${kcal},"protéines":40,"glucides":60,"lipides":25}`)!.macros).toEqual({ protein: 40, carbs: 60, fat: 25 });
    expect(parseEstimate(`{${kcal},"protein":40,"carbs":60,"fat":25}`)!.macros).toEqual({ protein: 40, carbs: 60, fat: 25 });
  });
  it('fourchettes « 60-80 », texte avec unité, sous-objet', () => {
    expect(parseEstimate(`{${kcal},"macros":{"proteines":"35-45 g","glucides":{"min":50,"max":70},"lipides":"25 g"}}`)!.macros).toEqual({ protein: 40, carbs: 60, fat: 25 });
  });
  it('une macro absente se déduit des deux autres et des kcal', () => {
    const e = parseEstimate(`{${kcal},"proteines":40,"glucides":60}`)!;
    expect(e.macros).toEqual({ protein: 40, carbs: 60, fat: Math.round((700 - 240 - 160) / 9) });
  });
  it('rien d\'exploitable : kcal seulement', () => expect(parseEstimate(`{${kcal},"proteines":"beaucoup"}`)!.macros).toBeUndefined());
});

import { estimateMeal } from './estimate';
import { makeAsk } from '../ai/client';
describe('estimation reproductible', () => {
  beforeEach(() => localStorage.removeItem('compagnon.estimates'));
  it('même description = même résultat, sans nouvel appel', async () => {
    const deps = await makeTestDeps();
    let n = 0;
    deps.ask.mockImplementation(async () => `{"kcalMin":${500 + 10 * n++},"kcalMax":700,"proteines":25,"glucides":70,"lipides":15}`);
    const a = await estimateMeal(deps, '2 tortillas, poulet');
    const b = await estimateMeal(deps, '  2 Tortillas,  POULET ');
    expect(b).toEqual(a);
    expect(deps.ask).toHaveBeenCalledTimes(1);
    expect(deps.ask.mock.calls[0][0].temperature).toBe(0);
  });
  it('makeAsk envoie la température, et la retire si le modèle la refuse', async () => {
    const bodies: any[] = [];
    const f = (async (_u: string, init: any) => {
      bodies.push(JSON.parse(init.body));
      return bodies.length === 1 ? new Response(JSON.stringify({ error: { message: '`temperature` is not supported' } }), { status: 400 }) : new Response(JSON.stringify({ content: [{ type: 'text', text: 'ok' }] }));
    }) as unknown as typeof fetch;
    const ask = makeAsk(async () => 'k', f);
    expect(await ask({ model: 'm', system: 's', messages: [], maxTokens: 1, temperature: 0 })).toBe('ok');
    expect(bodies[0].temperature).toBe(0); expect('temperature' in bodies[1]).toBe(false);
  });
});
