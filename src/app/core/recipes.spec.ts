import { CATEGORIES, RECIPES, recipesFor } from './recipes';

describe('RECIPES', () => {
  it('six catégories, au moins 4 recettes chacune, ids uniques', () => {
    expect(CATEGORIES.map(c => c.id)).toEqual(['petit-dejeuner', 'collation', 'avant-sport', 'dejeuner', 'diner', 'dessert']);
    for (const c of CATEGORIES) expect(recipesFor(c.id).length).toBeGreaterThanOrEqual(4);
    expect(new Set(RECIPES.map(r => r.id)).size).toBe(RECIPES.length);
  });
  it('chaque recette : ingrédients, étapes guidées, durée', () => {
    for (const r of RECIPES) {
      expect(r.ingredients.length, r.id).toBeGreaterThanOrEqual(2);
      expect(r.steps.length, r.id).toBeGreaterThanOrEqual(2);
      expect(r.steps.length, r.id).toBeLessThanOrEqual(12);
      expect(r.equipment.length, r.id).toBeGreaterThan(0);
      expect(r.serves, r.id).toBe(4);
      expect(r.steps.join(' '), r.id).not.toMatch(/\{[a-z0-9-]+\}/);
      for (const t of r.rawSteps.join(' ').match(/\{([a-z0-9-]+)\}/g) ?? []) expect(r.items.some(x => `{${x.id}}` === t), r.id + ' ' + t).toBe(true);
      expect(r.minutes, r.id).toBeGreaterThan(0);
    }
  });
  it('végétarien : ni viande, ni poisson', () => {
    const re = /viande|poulet|b(œ|oe)uf|porc|jambon|lardon|bacon|saucisse|poisson|thon|saumon|crevette|anchois|dinde|canard|agneau|veau|chorizo|gélatine|foie|merguez|surimi|cabillaud|sardine|maquereau|fruits de mer/i;
    for (const r of RECIPES) expect([r.title, ...r.ingredients, ...r.steps].join(' '), r.id).not.toMatch(re);
  });
  it('aucune morale sur la nourriture : ni calories, ni régime, ni « léger », ni culpabilité', () => {
    const re = /\bsain|calori|kcal|régime|léger|légère|minceur|détox|culpab|perdre|poids|maigr|tricher|craquer|interdit|raisonnable/i;
    for (const r of RECIPES) expect([r.title, r.tip ?? '', ...r.ingredients, ...r.steps].join(' '), r.id).not.toMatch(re);
  });

  it('chaque ingrédient commence par une quantité (ou « au goût »)', () => {
    for (const r of RECIPES) for (const i of r.ingredients) expect(i, r.id).toMatch(/^(\d|½|un |une )|au goût/);
  });
  it('« pour N personnes » valide', () => {
    for (const r of RECIPES) { expect(Number.isInteger(r.serves)).toBe(true); expect(r.serves).toBeGreaterThanOrEqual(1); expect(r.serves).toBeLessThanOrEqual(8); }
  });
});
