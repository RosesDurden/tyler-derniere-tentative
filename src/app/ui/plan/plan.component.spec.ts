import { TestBed } from '@angular/core/testing';
import { PlanComponent } from './plan.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';

async function setup() {
  const deps = await makeTestDeps();
  TestBed.configureTestingModule({ imports: [PlanComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const f = TestBed.createComponent(PlanComponent);
  await f.whenStable();
  const root = f.nativeElement as HTMLElement;
  return { root, click: async (s: string) => { root.querySelector<HTMLElement>(s)!.click(); await f.whenStable(); } };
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
});
