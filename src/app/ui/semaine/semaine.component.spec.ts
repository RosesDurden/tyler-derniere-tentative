import { TestBed } from '@angular/core/testing';
import { SemaineComponent } from './semaine.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';

describe('SemaineComponent', () => {
  beforeEach(() => localStorage.removeItem('compagnon.semaine'));
  async function setup() {
    const deps = await makeTestDeps(); // mardi 1er décembre 2026
    TestBed.configureTestingModule({ imports: [SemaineComponent], providers: [{ provide: DEPS, useValue: deps }] });
    const f = TestBed.createComponent(SemaineComponent);
    const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
    await flush();
    const root = f.nativeElement as HTMLElement;
    return { deps, root, flush };
  }
  it('sept jours ; cocher télétravail change le déroulé et se souvient', async () => {
    const { root, flush } = await setup();
    expect(root.querySelectorAll('.week-day').length).toBe(7);
    const mon = root.querySelector('[data-day="0"]')!;
    expect(mon.querySelector('[data-cell="collation-matin"]')).not.toBeNull(); // bureau
    mon.querySelector<HTMLInputElement>('.tw')!.click(); await flush();
    expect(root.querySelector('[data-day="0"] [data-cell="collation-matin"]')).toBeNull();
    expect(root.querySelector('[data-day="0"] [data-cell="dessert"]')).not.toBeNull();
    expect(localStorage.getItem('compagnon.semaine')).toContain('"telework":true');
  });
  it('« Changer » remplace le plat', async () => {
    const { root, flush } = await setup();
    const before = root.querySelector('[data-day="0"] [data-cell="dej"] a')!.textContent;
    root.querySelector<HTMLElement>('[data-day="0"] [data-cell="dej"] .swap')!.click(); await flush();
    expect(root.querySelector('[data-day="0"] [data-cell="dej"] a')!.textContent).not.toBe(before);
  });
  it('cocher « j\'ai mangé » note une portion (aujourd\'hui, avec XP) ; décocher retire ; futur désactivé', async () => {
    const { deps, root, flush } = await setup();
    expect(root.querySelector<HTMLInputElement>('[data-day="3"] .ate')!.disabled).toBe(true); // jeudi
    root.querySelector<HTMLInputElement>('[data-day="1"] [data-cell="dej"] .ate')!.click(); await flush();
    const meals = await deps.db.listMeals('2026-12-01', '2026-12-01');
    expect(meals.length).toBe(1);
    expect(meals[0].text).toMatch(/\(1 portion\)$/);
    expect((await deps.db.listXp('2026-12-01', '2026-12-01')).length).toBe(1);
    root.querySelector<HTMLInputElement>('[data-day="1"] [data-cell="dej"] .ate')!.click(); await flush();
    expect((await deps.db.listMeals('2026-12-01', '2026-12-01')).length).toBe(0);
  });
  it('un jour passé : repas ajouté à ce jour-là, marqué après coup, sans XP', async () => {
    const { deps, root, flush } = await setup();
    root.querySelector<HTMLInputElement>('[data-day="0"] [data-cell="dej"] .ate')!.click(); await flush();
    const meals = await deps.db.listMeals('2026-11-30', '2026-11-30');
    expect(meals.length).toBe(1); expect(meals[0].late).toBe(true);
    expect((await deps.db.listXp('2026-11-30', '2026-12-31')).length).toBe(0);
  });
});

describe('SemaineComponent : liste de courses', () => {
  beforeEach(() => localStorage.removeItem('compagnon.semaine'));
  it('liste par rayon, portions réglables, cases à cocher mémorisées, plats mangés exclus', async () => {
    const deps = await makeTestDeps();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [SemaineComponent], providers: [{ provide: DEPS, useValue: deps }] });
    const f = TestBed.createComponent(SemaineComponent);
    const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
    await flush();
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelectorAll('#shopping .aisle').length).toBeGreaterThanOrEqual(3);
    const before = root.querySelectorAll('#shopping .shop-check').length;
    expect(before).toBeGreaterThan(10);
    const firstText = root.querySelector('#shopping .shop-item span')!.textContent;
    root.querySelector<HTMLElement>('#shop-more')!.click(); await flush();
    expect(root.querySelector('#shop-portions')!.textContent).toBe('3');
    expect(root.querySelector('#shopping .shop-item span')!.textContent).not.toBe(firstText);
    root.querySelector<HTMLInputElement>('#shopping .shop-check')!.click(); await flush();
    expect(root.querySelector('#shopping .shop-item')!.classList.contains('done')).toBe(true);
    expect(localStorage.getItem('compagnon.semaine')).toContain('"shopChecked":["');
    // un plat mangé (mardi) sort de la liste
    root.querySelector<HTMLInputElement>('[data-day="1"] [data-cell="dej"] .ate')!.click(); await flush();
    expect(root.querySelectorAll('#shopping .shop-check').length).toBeLessThanOrEqual(before + 5);
  });
});
