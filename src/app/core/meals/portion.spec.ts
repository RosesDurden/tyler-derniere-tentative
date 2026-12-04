import { fixRecipePortions, portionText } from './portion';
import { makeTestDeps } from '../../testing/helpers';
import { saveMeal } from './estimate';

describe('portion', () => {
  it('portionText ajoute « (1 portion) » une seule fois', () => {
    expect(portionText('Curry')).toBe('Curry (1 portion)');
    expect(portionText('Curry (1 portion)')).toBe('Curry (1 portion)');
  });
  it('corrige les repas déjà notés depuis une recette, pas les autres, et reste idempotent', async () => {
    const deps = await makeTestDeps();
    await saveMeal(deps, 'Porridge banane-cannelle', null, { recipeId: 'porridge' });
    await saveMeal(deps, 'Des pâtes', { kcalMin: 500, kcalMax: 600 });
    expect(await fixRecipePortions(deps)).toBe(1);
    expect(await fixRecipePortions(deps)).toBe(0);
    const t = (await deps.db.listMeals('0000-01-01', '9999-12-31')).map(m => m.text).sort();
    expect(t).toEqual(['Des pâtes', 'Porridge banane-cannelle (1 portion)']);
  });
});
