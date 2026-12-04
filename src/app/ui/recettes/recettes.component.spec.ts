import { TestBed } from '@angular/core/testing';
import { RecettesComponent } from './recettes.component';
import { CATEGORIES, recipesFor } from '../../core/recipes';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';

describe('RecettesComponent', () => {
  async function setup() {
    const deps = await makeTestDeps();
    TestBed.configureTestingModule({ imports: [RecettesComponent], providers: [{ provide: DEPS, useValue: deps }] });
    const f = TestBed.createComponent(RecettesComponent);
    const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
    await flush();
    const root = f.nativeElement as HTMLElement;
    return { deps, root, click: async (s: string) => { root.querySelector<HTMLElement>(s)!.click(); await flush(); } };
  }

  it('catégories, liste des recettes ; au toucher, ingrédients et étapes', async () => {
    const { root, click } = await setup();
    expect(root.querySelectorAll('.cat-choice').length).toBe(CATEGORIES.length + 1); // + Favoris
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

  it('étoile : un favori se note, reste après rechargement, se retire', async () => {
    const { deps, root, click } = await setup();
    const star = () => root.querySelector<HTMLElement>('.fav-star')!;
    expect(star().getAttribute('aria-pressed')).toBe('false');
    expect(star().getAttribute('aria-label')).toMatch(/favoris/);
    await click('.fav-star');
    expect(star().getAttribute('aria-pressed')).toBe('true');
    expect((await deps.db.getSettings()).favorites.length).toBe(1);
    await click('.cat-choice[data-id="favoris"]');
    expect(root.querySelectorAll('.recipe-head').length).toBe(1);
    await click('.fav-star');
    expect((await deps.db.getSettings()).favorites).toEqual([]);
    expect(root.querySelectorAll('.recipe-head').length).toBe(0);
    expect(root.textContent).toMatch(/étoile/);
  });

  it('« Plus d\'idées » ajoute de nouvelles recettes, qu\'on peut aussi mettre en favori', async () => {
    const { deps, root, click } = await setup();
    const before = root.querySelectorAll('.recipe-head').length;
    await click('#more-ideas');
    expect(root.querySelectorAll('.recipe-head').length).toBe(before + 4);
    await click('#more-ideas');
    expect(root.querySelectorAll('.recipe-head').length).toBe(before + 8);
    const stars = root.querySelectorAll<HTMLElement>('.fav-star');
    stars[stars.length - 1].click();
    await new Promise(r => setTimeout(r, 60));
    expect((await deps.db.getSettings()).favorites[0]).toMatch(/^g:petit-dejeuner:\d+$/);
  });

  it('quantités visibles et « pour N personne(s) » ; « J\'ai mangé ça » ajoute aux repas du jour, sans chiffres, avec XP', async () => {
    const { deps, root, click } = await setup();
    await click('.recipe-head');
    expect(root.querySelector('.recipe-body .ingredients li')!.textContent).toMatch(/^\d+ g de flocons/);
    expect(root.querySelector('.recipe-body .serves')!.textContent).toMatch(/Pour 4 portions/);
    await click('.log-meal');
    expect(root.querySelector('#logged')!.textContent).toMatch(/repas d'aujourd'hui/);
    const meals = await deps.db.listMeals('2026-12-01', '2026-12-01');
    expect(meals.length).toBe(1);
    expect(meals[0].text).toBe('Porridge banane-cannelle (1 portion)');
    expect(meals[0].kcalMin).toBeNull();
    expect(meals[0].recipeId).toBe('porridge');
    expect((await deps.db.listXp('2026-12-01', '2026-12-01')).map(e => e.kind)).toEqual(['meal']);
  });
});
