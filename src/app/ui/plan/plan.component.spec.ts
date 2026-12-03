import { TestBed } from '@angular/core/testing';
import { PlanComponent } from './plan.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';

async function setup() {
  const deps = await makeTestDeps();
  TestBed.configureTestingModule({ imports: [PlanComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const f = TestBed.createComponent(PlanComponent);
  const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
  await flush();
  const root = f.nativeElement as HTMLElement;
  return { deps, root, click: async (s: string) => { root.querySelector<HTMLElement>(s)!.click(); await flush(); } };
}

describe('PlanComponent', () => {
  it('propose une journée avec des liens vers les recettes, sans aucun chiffre de calories', async () => {
    const { root } = await setup();
    expect(root.querySelectorAll('.plan-slot').length).toBe(6);
    expect(root.querySelector<HTMLAnchorElement>('.plan-slot a.recipe-link')!.getAttribute('href')).toMatch(/^#\/recettes\?cat=.+&open=.+/);
    expect(Array.from(root.querySelectorAll('.plan-slot')).map(e => e.textContent).join(' ')).not.toMatch(/kcal|calori|objectif|\d{3}/i);
  });
  it('sport ajoute une collation ; sortie remplace le dîner par une note', async () => {
    const { root, click } = await setup();
    await click('#sport');
    expect(root.querySelectorAll('.plan-slot').length).toBe(7);
    await click('#sortie');
    expect(root.querySelector('#sortie-note')!.textContent).toMatch(/comme d'habitude/);
    expect(root.querySelector('.plan-slot[data-slot="dessert"]')).toBeNull();
  });
  it('explique clairement ce que la rubrique ne fait pas', async () => {
    const { root } = await setup();
    expect(root.querySelector('#plan-scope')!.textContent).toMatch(/diététicien/);
  });

  it('« Remplacer » change une seule recette, de la même catégorie', async () => {
    const { root, click } = await setup();
    const titles = () => Array.from(root.querySelectorAll('.plan-slot')).map(e => e.querySelector('.recipe-link')!.textContent);
    const before = titles();
    await click('.plan-slot[data-slot="dejeuner"] .swap');
    const after = titles();
    expect(after.filter((t, i) => t !== before[i]).length).toBe(1);
    expect(after[2]).not.toBe(before[2]);
    expect(root.querySelector<HTMLAnchorElement>('.plan-slot[data-slot="dejeuner"] a.recipe-link')!.getAttribute('href')).toMatch(/cat=dejeuner/);
  });
  it('étoile dans le plan : met la recette en favori', async () => {
    const { root, click } = await setup();
    await click('.plan-slot[data-slot="diner"] .fav-star');
    expect(root.querySelector('.plan-slot[data-slot="diner"] .fav-star')!.getAttribute('aria-pressed')).toBe('true');
  });

  it('« J\'ai mangé ça » dans le plan : ajoute la recette aux repas du jour', async () => {
    const { deps, root, click } = await setup();
    await click('.plan-slot[data-slot="dejeuner"] .log-meal');
    expect(root.querySelector('#logged')!.textContent).toMatch(/repas d'aujourd'hui/);
    expect((await deps.db.listMeals('2026-12-01', '2026-12-01')).length).toBe(1);
  });
});
