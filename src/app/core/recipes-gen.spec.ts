import { generateRecipe, findRecipe, randomRecipe, isFavoriteId } from './recipes-gen';
import { CATEGORIES } from './recipes';

const VEG = /viande|poulet|b(œ|oe)uf|porc|jambon|lardon|bacon|saucisse|poisson|thon|saumon|crevette|anchois|dinde|canard|agneau|veau|chorizo|gélatine|foie|merguez|surimi|cabillaud|sardine|maquereau/i;
const MORAL = /\bsain|calori|kcal|régime|léger|légère|minceur|détox|culpab|perdre|poids|maigr|tricher|craquer|interdit|raisonnable/i;

describe('generateRecipe', () => {
  it('déterministe : même catégorie et même graine, même recette', () => {
    for (const c of CATEGORIES) expect(generateRecipe(c.id, 7)).toEqual(generateRecipe(c.id, 7));
  });
  it('structure valide, végétarienne, sans morale, sans chiffre dans « ce que ça apporte »', () => {
    for (const c of CATEGORIES) for (let seed = 0; seed < 300; seed++) {
      const r = generateRecipe(c.id, seed);
      expect(r.category).toBe(c.id);
      expect(r.ingredients.length).toBeGreaterThanOrEqual(2);
      expect(r.steps.length).toBeGreaterThanOrEqual(2);
      expect(r.steps.length).toBeLessThanOrEqual(12);
      expect(r.equipment.length).toBeGreaterThan(0);
      expect(r.steps.join(' ')).not.toMatch(/\{[a-z0-9-]+\}/);
      expect(r.contains).toBeTruthy();
      expect(r.serves).toBe(4);
      for (const i of r.ingredients) expect(i, r.id).toMatch(/^(\d|½|un |une )|au goût/);
      expect(r.contains).not.toMatch(/\d/);
      const all = [r.title, ...r.ingredients, ...r.steps, r.contains].join(' ');
      expect(all, r.id).not.toMatch(VEG);
      expect(all, r.id).not.toMatch(MORAL);
    }
  });
  it('presque infini : des centaines de recettes différentes par catégorie', () => {
    for (const c of ['petit-dejeuner', 'dejeuner', 'diner', 'dessert', 'collation', 'avant-sport'] as const) {
      expect(new Set(Array.from({ length: 400 }, (_, i) => generateRecipe(c, i).title)).size, c).toBeGreaterThanOrEqual(100);
    }
  });
});

describe('findRecipe / randomRecipe', () => {
  it('retrouve une recette écrite à la main et une recette générée par son id', () => {
    expect(findRecipe('porridge')!.title).toMatch(/Porridge/);
    const g = generateRecipe('diner', 42);
    expect(g.id).toBe('g:diner:42');
    expect(findRecipe(g.id)).toEqual(g);
  });
  it('id inconnu ou mal formé : null', () => {
    for (const bad of ['', 'nope', 'g:diner:x', 'g:inconnu:3', 'g:diner:-1']) expect(findRecipe(bad)).toBeNull();
  });
  it('randomRecipe : bonne catégorie, jamais la recette exclue', () => {
    let n = 0;
    const rand = () => (n++ % 10) / 10;
    for (let i = 0; i < 50; i++) {
      const r = randomRecipe('dessert', 'crumble', rand);
      expect(r.category).toBe('dessert');
      expect(r.id).not.toBe('crumble');
    }
  });
  it("isFavoriteId n'accepte que des ids valides", () => {
    expect(isFavoriteId('porridge')).toBe(true);
    expect(isFavoriteId('g:dessert:12')).toBe(true);
    expect(isFavoriteId('<script>')).toBe(false);
  });
});
