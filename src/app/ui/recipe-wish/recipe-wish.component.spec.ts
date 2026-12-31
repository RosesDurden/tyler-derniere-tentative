import { TestBed } from '@angular/core/testing';
import { RecipeWishComponent } from './recipe-wish.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';

const pancakes = (carbs: number) => JSON.stringify({ recettes: [{ titre: 'Pancakes à la banane', portions: 1, minutes: 15, macros: { glucides: carbs, proteines: 30, lipides: 10 },
  ingredients: [{ nom: 'banane', quantite: '1 banane (120 g)' }, { nom: 'flocons d\'avoine', quantite: '40 g' }], materiel: ['poêle'], etapes: ['Écrase.', 'Cuis.'], manque: [] }] });

async function setup(reply: string) {
  const deps = await makeTestDeps();
  deps.ask.mockImplementation(async () => reply);
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ imports: [RecipeWishComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const f = TestBed.createComponent(RecipeWishComponent);
  const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
  await flush();
  const root = f.nativeElement as HTMLElement;
  const fill = (id: string, v: string) => { root.querySelector<HTMLInputElement | HTMLTextAreaElement>(id)!.value = v; };
  return { deps, root, flush, fill };
}

describe('RecipeWishComponent', () => {
  it('une demande vide invite à écrire', async () => {
    const { root, flush } = await setup(pancakes(40));
    root.querySelector<HTMLElement>('#wish-go')!.click(); await flush();
    expect(root.querySelector('#wish-hint')!.textContent).toContain('pancakes');
  });
  it('demande + objectif de macros : la requête les contient, la recette est pour une personne avec ses macros', async () => {
    const { deps, root, flush, fill } = await setup(pancakes(41));
    fill('#wish', 'des pancakes à la banane'); fill('#goal-carbs', '40'); fill('#goal-protein', '30'); fill('#goal-fat', '10');
    root.querySelector<HTMLElement>('#wish-go')!.click(); await flush();
    const sent = deps.ask.mock.calls[0][0].messages[0].content as string;
    expect(sent).toContain('pancakes'); expect(sent).toContain('40 g de glucides'); expect(sent).toContain('30 g de protéines'); expect(sent).toContain('10 g de lipides');
    expect(root.querySelector('.idea h3')!.textContent).toContain('Pancakes à la banane');
    expect(root.querySelector('.idea .note')!.textContent).toContain('1 personne');
    expect(root.querySelector('.idea .meal-chips')!.textContent).toContain('Gluc. 41 g');
    expect(root.querySelector('.idea .meal-chips')!.textContent).toContain('≈ 374 kcal'); // 41×4 + 30×4 + 10×9
    expect(root.querySelector('#goal-note')!.textContent).toContain('atteint');
  });
  it('une recette trop éloignée de l\'objectif le dit calmement', async () => {
    const { root, flush, fill } = await setup(pancakes(90));
    fill('#wish', 'pancakes'); fill('#goal-carbs', '40');
    root.querySelector<HTMLElement>('#wish-go')!.click(); await flush();
    expect(root.querySelector('#goal-note')!.textContent).toContain('éloigné pour glucides');
  });
  it('« J\'ai mangé ça » note une portion avec ses macros et le calcul kcal, sans nouvel appel à l\'IA', async () => {
    const { deps, root, flush, fill } = await setup(pancakes(40));
    fill('#wish', 'pancakes');
    root.querySelector<HTMLElement>('#wish-go')!.click(); await flush();
    root.querySelector<HTMLElement>('.log-idea')!.click(); await flush();
    const [m] = await deps.db.listMeals('2026-12-01', '2026-12-01');
    expect(m.text).toBe('Pancakes à la banane (1 portion)');
    expect(m.macros).toEqual({ carbs: 40, protein: 30, fat: 10 });
    expect(Math.round((m.kcalMin! + m.kcalMax!) / 2)).toBe(370);
    expect(deps.ask).toHaveBeenCalledTimes(1);
  });
});
