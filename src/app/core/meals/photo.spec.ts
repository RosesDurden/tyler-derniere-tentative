import { identifyFoods, parseFoods, foodsToText } from './photo';
import { makeTestDeps } from '../../testing/helpers';

describe('photo', () => {
  it('parseFoods lit une liste JSON, nettoie, limite à 12 éléments', () => {
    expect(parseFoods('{"aliments":["pâtes"," sauce tomate ","",3]}')).toEqual(['pâtes', 'sauce tomate']);
    expect(parseFoods('Voici : {"aliments":["riz"]} merci')).toEqual(['riz']);
    expect(parseFoods('{"aliments":' + JSON.stringify(Array.from({ length: 20 }, (_, i) => 'a' + i)) + '}')!.length).toBe(12);
    expect(parseFoods('pas du json')).toBeNull();
    expect(parseFoods('{"aliments":[]}')).toEqual([]);
  });
  it("identifyFoods envoie l'image et renvoie la liste ; erreur réseau → raison", async () => {
    const deps = await makeTestDeps(async () => '{"aliments":["pâtes","salade"]}');
    const r = await identifyFoods(deps, 'AAAA');
    expect(r).toEqual({ ok: true, foods: ['pâtes', 'salade'] });
    const req = (deps.ask as any).mock.calls[0][0];
    expect(req.messages[0].content[0]).toMatchObject({ type: 'image' });
    const bad = await makeTestDeps(async () => 'bof');
    expect(await identifyFoods(bad, 'AAAA')).toEqual({ ok: false, reason: 'invalid' });
    const down = await makeTestDeps(async () => { const { AiError } = await import('../ai/client'); throw new AiError('network'); });
    expect(await identifyFoods(down, 'AAAA')).toEqual({ ok: false, reason: 'network' });
  });
  it("foodsToText : cochés tels quels, non cochés remplacés par la correction, sinon ignorés ; ajouts à la fin", () => {
    const items = [
      { name: 'pâtes', ok: true, fix: '', qty: 1 },
      { name: 'riz', ok: false, fix: 'quinoa', qty: 1 },
      { name: 'sauce', ok: false, fix: '  ', qty: 1 },
    ];
    expect(foodsToText(items, 'salade, pain')).toBe('pâtes, quinoa, salade, pain');
    expect(foodsToText([], '')).toBe('');
  });
  it("la consigne ne demande ni jugement ni quantité calorique", async () => {
    const deps = await makeTestDeps(async () => '{"aliments":[]}');
    await identifyFoods(deps, 'AAAA');
    const sys: string = (deps.ask as any).mock.calls[0][0].system;
    expect(sys).toMatch(/aliments/);
    expect(sys).not.toMatch(/calor|kcal|trop|sain/i);
  });
  it("plusieurs exemplaires : « 3 × tortilla » ; quantité bornée entre 1 et 20 ; un élément ignoré reste ignoré", () => {
    const items = [
      { name: 'tortilla', ok: true, fix: '', qty: 3 },
      { name: 'sauce', ok: false, fix: '', qty: 5 },
      { name: 'pomme', ok: true, fix: '', qty: 99 },
      { name: 'pain', ok: true, fix: '', qty: 0 },
    ];
    expect(foodsToText(items, '')).toBe('3 × tortilla, 20 × pomme, pain');
  });
});
