import { planFor, SORTIE_NOTE } from './plan';
import { RECIPES } from './recipes';

describe('recipes: ce que ça contient', () => {
  it('chaque recette dit ce qu\'elle apporte, sans chiffre ni calorie', () => {
    for (const r of RECIPES) {
      expect(r.contains, r.id).toBeTruthy();
      expect(r.contains, r.id).not.toMatch(/\d|kcal|calori/i);
    }
  });
});

describe('planFor', () => {
  it('journée : 6 moments sans sport (petit déj, collation matin, déjeuner, collation après-midi, dîner, dessert)', () => {
    const p = planFor('2026-12-03', 0, { sport: false, sortie: false });
    expect(p.map(s => s.slot)).toEqual(['petit-dejeuner', 'collation-matin', 'dejeuner', 'collation-aprem', 'diner', 'dessert']);
    expect(p.every(s => s.recipe)).toBe(true);
  });
  it('avec sport : une collation avant le sport s\'ajoute avant le dîner… et vient de la bonne catégorie', () => {
    const p = planFor('2026-12-03', 0, { sport: true, sortie: false });
    expect(p.map(s => s.slot)).toContain('avant-sport');
    expect(p.find(s => s.slot === 'avant-sport')!.recipe!.category).toBe('avant-sport');
  });
  it('les deux collations sont différentes ; stable dans la journée ; « une autre » change', () => {
    const a = planFor('2026-12-03', 0, { sport: false, sortie: false });
    expect(a.find(s => s.slot === 'collation-matin')!.recipe!.id).not.toBe(a.find(s => s.slot === 'collation-aprem')!.recipe!.id);
    expect(planFor('2026-12-03', 0, { sport: false, sortie: false })).toEqual(a);
    expect(planFor('2026-12-03', 1, { sport: false, sortie: false })).not.toEqual(a);
  });
  it('sortie ce soir : le dîner et le dessert deviennent une note rassurante, le reste ne bouge pas', () => {
    const base = planFor('2026-12-03', 0, { sport: false, sortie: false });
    const s = planFor('2026-12-03', 0, { sport: false, sortie: true });
    expect(s.find(x => x.slot === 'diner')!.recipe).toBeNull();
    expect(s.find(x => x.slot === 'diner')!.note).toBe(SORTIE_NOTE);
    expect(s.some(x => x.slot === 'dessert')).toBe(false);
    for (const slot of ['petit-dejeuner', 'collation-matin', 'dejeuner', 'collation-aprem']) {
      expect(s.find(x => x.slot === slot)!.recipe!.id).toBe(base.find(x => x.slot === slot)!.recipe!.id);
    }
    expect(SORTIE_NOTE).toMatch(/comme d'habitude/);
    expect(SORTIE_NOTE).not.toMatch(/calori|kcal|compens|priver ce|sauter/i);
  });
});
