import { TestBed } from '@angular/core/testing';
import { RecettesComponent } from './recettes.component';
import { CATEGORIES, recipesFor } from '../../core/recipes';

describe('RecettesComponent', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [RecettesComponent] });
    const f = TestBed.createComponent(RecettesComponent);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    return { root, click: async (s: string) => { root.querySelector<HTMLElement>(s)!.click(); await f.whenStable(); } };
  }

  it('catégories, liste des recettes ; au toucher, ingrédients et étapes', async () => {
    const { root, click } = await setup();
    expect(root.querySelectorAll('.cat-choice').length).toBe(CATEGORIES.length);
    expect(root.querySelectorAll('.recipe-head').length).toBe(recipesFor('petit-dejeuner').length);
    expect(root.querySelector('.recipe-body')).toBeNull();
    await click('.recipe-head');
    expect(root.querySelector('.recipe-head')!.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelectorAll('.recipe-body .ingredients li').length).toBeGreaterThanOrEqual(3);
    expect(root.querySelectorAll('.recipe-body .steps li').length).toBeGreaterThanOrEqual(2);
  });

  it('changer de catégorie change la liste', async () => {
    const { root, click } = await setup();
    await click('.cat-choice[data-id="dessert"]');
    expect(root.querySelectorAll('.recipe-head').length).toBe(recipesFor('dessert').length);
    expect(root.querySelector('.cat-choice[data-id="dessert"]')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('végétarien annoncé, aucun chiffre de calories, ton sans règle', async () => {
    const { root } = await setup();
    expect(root.textContent).toMatch(/végétarien/);
    expect(root.textContent).not.toMatch(/kcal|calori/i);
  });
});
