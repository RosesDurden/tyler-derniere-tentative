import { CATEGORIES, RECIPES, recipesFor } from './recipes';

describe('RECIPES', () => {
  it('six catégories, au moins 4 recettes chacune, ids uniques', () => {
    expect(CATEGORIES.map(c => c.id)).toEqual(['petit-dejeuner', 'collation', 'avant-sport', 'dejeuner', 'diner', 'dessert']);
    for (const c of CATEGORIES) expect(recipesFor(c.id).length).toBeGreaterThanOrEqual(4);
    expect(new Set(RECIPES.map(r => r.id)).size).toBe(RECIPES.length);
  });
  it('chaque recette : ingrédients, 2 à 4 étapes, durée', () => {
    for (const r of RECIPES) {
      expect(r.ingredients.length, r.id).toBeGreaterThanOrEqual(2);
      expect(r.steps.length, r.id).toBeGreaterThanOrEqual(2);
      expect(r.steps.length, r.id).toBeLessThanOrEqual(4);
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

  it('chaque ingrédient a un ordre de grandeur en mesures de cuisine (poignée, cuillère, tranche…)', () => {
    const Q = /\d|½|poignée|cuillère|pincée|filet|noisette|au goût|à ta guise|tranche|carré|pot|bol|verre|boîte|boule|gousse/;
    for (const r of RECIPES) for (const i of r.ingredients) {
      expect(i, r.id + ' : ' + i).toContain(' : ');
      expect(i.split(' : ')[1], r.id + ' : ' + i).toMatch(Q);
    }
  });
  it('« pour N personnes » valide', () => {
    for (const r of RECIPES) { expect(Number.isInteger(r.serves)).toBe(true); expect(r.serves).toBeGreaterThanOrEqual(1); expect(r.serves).toBeLessThanOrEqual(6); }
  });
});
