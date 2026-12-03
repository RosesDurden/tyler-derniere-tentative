import { makeTestDeps } from '../../testing/helpers';
import { parseEstimate, estimateMeal, saveMeal, parseManualKcal, resolveEatenAt } from './estimate';
import { AiError } from '../ai/client';

describe('parseEstimate', () => {
  it('tolère décimaux, nombres en texte et texte autour', () => {
    expect(parseEstimate('Voici : {"kcalMin": 450.4, "kcalMax": "600"} voilà')).toEqual({ kcalMin: 450, kcalMax: 600 });
  });

  it('lit une estimation valide, avec ou sans bloc de code', () => {
    expect(parseEstimate('{"kcalMin":450,"kcalMax":600}')).toEqual({ kcalMin: 450, kcalMax: 600 });
    expect(parseEstimate('```json\n{"kcalMin":450,"kcalMax":600}\n```')).toEqual({ kcalMin: 450, kcalMax: 600 });
    expect(parseEstimate('{"kcalMin":500,"kcalMax":500}')).toEqual({ kcalMin: 500, kcalMax: 500 });
  });
  it("accepte des variantes de formulation : espaces dans les milliers, autres clés, phrase avec « kcal »", () => {
    expect(parseEstimate('{"kcalMin":"1 200","kcalMax":"1 600"}')).toEqual({ kcalMin: 1200, kcalMax: 1600 });
    expect(parseEstimate('{"min":900,"max":1100}')).toEqual({ kcalMin: 900, kcalMax: 1100 });
    expect(parseEstimate('Environ 1 200 à 1 600 kcal pour ce repas.')).toEqual({ kcalMin: 1200, kcalMax: 1600 });
    expect(parseEstimate('Ça fait 800-1000 kcal.')).toEqual({ kcalMin: 800, kcalMax: 1000 });
  });
  it('rejette tout le reste', () => {
    for (const bad of ['', 'je ne sais pas', '{"kcalMin":-5,"kcalMax":100}', '{"kcalMin":600,"kcalMax":450}',
      '{"kcalMin":0,"kcalMax":0}', '{"kcalMin":100,"kcalMax":50000}', '{"kcalMin":"abc","kcalMax":1}',
      '{"kcalMin":100}', '[1,2]', '{"kcalMin":null,"kcalMax":null}'])
      expect(parseEstimate(bad)).toBeNull();
  });
});

describe('estimateMeal : réponse illisible', () => {
  it("garde un extrait de la réponse pour le diagnostic", async () => {
    const deps = await makeTestDeps(async () => "Je ne peux pas estimer sans plus d'informations.");
    expect(await estimateMeal(deps, 'x')).toMatchObject({ ok: false, reason: 'invalid', detail: expect.stringContaining('plus d\'informations') });
  });
});

describe('parseManualKcal', () => {
  it('accepte un entier entre 1 et 20000', () => {
    expect(parseManualKcal('650')).toBe(650);
    expect(parseManualKcal(' 20000 ')).toBe(20000);
    for (const bad of ['', '0', '-3', '20001', 'abc', '12.5']) expect(parseManualKcal(bad)).toBeNull();
  });
});

describe('estimateMeal', () => {
  it("texte vide : invalid, aucun appel à l'IA", async () => {
    const deps = await makeTestDeps();
    expect(await estimateMeal(deps, '   ')).toEqual({ ok: false, reason: 'invalid' });
    expect(deps.ask).not.toHaveBeenCalled();
  });
  it('demande à MODEL_LIGHT et renvoie la fourchette', async () => {
    const deps = await makeTestDeps();
    deps.ask.mockResolvedValue('{"kcalMin":300,"kcalMax":400}');
    expect(await estimateMeal(deps, '2 œufs, du pain')).toEqual({ ok: true, estimate: { kcalMin: 300, kcalMax: 400 } });
    const req = deps.ask.mock.calls[0][0];
    expect(req.model).toBe('claude-haiku-5-5');
    expect(req.messages).toEqual([{ role: 'user', content: '2 œufs, du pain' }]);
  });
  it('réponse absurde donne invalid et rien n\'est enregistré', async () => {
    const deps = await makeTestDeps();
    deps.ask.mockResolvedValue('{"kcalMin":100,"kcalMax":50000}');
    expect(await estimateMeal(deps, 'pâtes')).toMatchObject({ ok: false, reason: 'invalid' });
    expect(await deps.db.listMeals('2000-01-01', '2100-01-01')).toEqual([]);
  });
  it('AiError donne { ok:false, reason:<kind> }', async () => {
    const deps = await makeTestDeps();
    deps.ask.mockRejectedValue(new AiError('network'));
    expect(await estimateMeal(deps, 'pâtes')).toEqual({ ok: false, reason: 'network' });
  });
});

describe('saveMeal', () => {
  it('un repas à 01 h est rangé sous la veille', async () => {
    const deps = await makeTestDeps(undefined, new Date(2026, 11, 2, 1, 0));
    const meal = await saveMeal(deps, 'pâtes', { kcalMin: 600, kcalMax: 800 });
    expect(meal.dayKey).toBe('2026-12-01');
    expect(await deps.db.listMeals('2026-12-01', '2026-12-01')).toEqual([meal]);
  });
  it('on peut noter sans chiffres : kcalMin et kcalMax valent null', async () => {
    const deps = await makeTestDeps();
    const meal = await saveMeal(deps, 'une pomme', null);
    expect(meal.kcalMin).toBeNull();
    expect(meal.kcalMax).toBeNull();
  });
});

describe('resolveEatenAt (heure corrigée)', () => {
  const now = new Date(2026, 11, 3, 10, 0);
  it('sans heure voulue : null extras, maintenant', () => {
    expect(resolveEatenAt(now, undefined)).toEqual({ createdAt: now.toISOString(), dayKey: '2026-12-03' });
  });
  it('hier 23:00 : rangé sous la bonne journée', () => {
    const w = new Date(2026, 11, 2, 23, 0);
    expect(resolveEatenAt(now, w)).toEqual({ createdAt: w.toISOString(), dayKey: '2026-12-02', eatenAt: w.toISOString() });
  });
  it('frontière 04:00 : 03:59 appartient à la veille, 04:01 au jour', () => {
    const n = new Date(2026, 11, 3, 12, 0);
    expect(resolveEatenAt(n, new Date(2026, 11, 3, 3, 59))!.dayKey).toBe('2026-12-02');
    expect(resolveEatenAt(n, new Date(2026, 11, 3, 4, 1))!.dayKey).toBe('2026-12-03');
  });
  it('futur ou plus de 48 h en arrière : refusé', () => {
    expect(resolveEatenAt(now, new Date(2026, 11, 3, 10, 5))).toBeNull();
    expect(resolveEatenAt(now, new Date(2026, 11, 1, 9, 0))).toBeNull();
    expect(resolveEatenAt(now, new Date(NaN))).toBeNull();
  });
});

describe('saveMeal avec extras', () => {
  it('enregistre recette, humeur, contexte (≤ 140) et heure corrigée', async () => {
    const deps = await makeTestDeps(undefined, new Date(2026, 11, 3, 10, 0));
    const w = new Date(2026, 11, 2, 23, 0);
    const m = await saveMeal(deps, 'pâtes', null, { recipeId: 'porridge', mood: 'Fatigue', context: 'x'.repeat(200), eatenAt: w });
    expect(m).toMatchObject({ recipeId: 'porridge', mood: 'Fatigue', dayKey: '2026-12-02', eatenAt: w.toISOString() });
    expect(m.context!.length).toBe(140);
  });
  it('humeur inconnue ignorée ; sans extras, aucun champ en plus', async () => {
    const deps = await makeTestDeps();
    const m = await saveMeal(deps, 'pain', null, { mood: 'x' as any });
    expect('mood' in m).toBe(false);
    const n = await saveMeal(deps, 'pain', null);
    expect(Object.keys(n).sort()).toEqual(['createdAt', 'dayKey', 'id', 'kcalMax', 'kcalMin', 'text']);
  });
  it('heure future : erreur, rien d\'écrit', async () => {
    const deps = await makeTestDeps(undefined, new Date(2026, 11, 3, 10, 0));
    await expect(saveMeal(deps, 'pain', null, { eatenAt: new Date(2026, 11, 3, 20, 0) })).rejects.toThrow('eaten-at');
    expect(await deps.db.listMeals('2026-12-03', '2026-12-03')).toEqual([]);
  });
});
