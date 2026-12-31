import { mergeNames, parseIdeas, parseList, identifyPantry, suggestIdeas } from './pantry';
import { makeTestDeps } from '../testing/helpers';

const good = { recettes: [{ titre: 'Curry de lentilles', minutes: 35, ingredients: [{ nom: 'lentilles corail', quantite: '240 g' }, { nom: 'lait de coco', quantite: '400 ml' }], materiel: ['casserole'], etapes: ['Rince les lentilles.', 'Cuis 15 minutes.'], manque: ['coriandre'] }] };

describe('pantry', () => {
  it('parseList tolère du texte autour et rejette le reste', () => {
    expect(parseList('Voici {"aliments":[" lait ","œufs",3]} ok', 'aliments', 40)).toEqual(['lait', 'œufs']);
    expect(parseList('rien', 'aliments', 40)).toBeNull();
  });
  it('mergeNames sans doublons ni casse', () => expect(mergeNames(['Lait', 'riz'], ['lait', 'Pâtes'])).toEqual(['Lait', 'riz', 'Pâtes']));
  it('parseIdeas valide, borne et écarte viande ou calories', () => {
    expect(parseIdeas(JSON.stringify(good))![0]).toMatchObject({ title: 'Curry de lentilles', minutes: 35, missing: ['coriandre'] });
    const bad = { recettes: [{ ...good.recettes[0], titre: 'Poulet rôti' }, { ...good.recettes[0], etapes: ['Peu de calories.', 'Cuis.'] }, { titre: 'x', ingredients: [], etapes: [] }] };
    expect(parseIdeas(JSON.stringify(bad))).toEqual([]);
    expect(parseIdeas('pas du json')).toBeNull();
  });
  it('identifyPantry et suggestIdeas passent par deps.ask', async () => {
    const deps = await makeTestDeps();
    let n = 0;
    deps.ask.mockImplementation(async () => (n++ === 0 ? '{"aliments":["riz","tomates"]}' : JSON.stringify(good)));
    expect(await identifyPantry(deps, 'AAA')).toEqual({ ok: true, foods: ['riz', 'tomates'] });
    const r = await suggestIdeas(deps, ['lentilles']);
    expect(r.ok && r.ideas.length).toBe(1);
    deps.ask.mockImplementation(async () => 'bla');
    expect(await suggestIdeas(deps, ['riz'])).toMatchObject({ ok: false, reason: 'invalid' });
  });
});

import { ideaFromWish } from './pantry';
describe('ideaFromWish', () => {
  it('une demande libre donne une seule recette, avec le nombre de portions', async () => {
    const deps = await makeTestDeps();
    deps.ask.mockImplementation(async (r: { messages: { content: string }[] }) => JSON.stringify({ recettes: [{ ...good.recettes[0], titre: 'Smoothie ananas cacahuète', portions: 2 }, good.recettes[0]], echo: r.messages[0].content }));
    const r = await ideaFromWish(deps, 'un smoothie avec ananas, beurre de cacahuète');
    expect(r.ok && r.ideas.length).toBe(1);
    expect(r.ok && r.ideas[0]).toMatchObject({ title: 'Smoothie ananas cacahuète', portions: 2 });
    expect(deps.ask.mock.calls[0][0].messages[0].content).toContain('ananas');
    expect(await ideaFromWish(deps, '   ')).toMatchObject({ ok: false });
    await ideaFromWish(deps, 'pancakes', { carbs: 40, protein: 30, fat: 10 });
    expect(deps.ask.mock.calls.at(-1)![0].messages[0].content).toContain('Objectif par portion : environ 40 g de glucides, 30 g de protéines, 10 g de lipides');
  });
});
