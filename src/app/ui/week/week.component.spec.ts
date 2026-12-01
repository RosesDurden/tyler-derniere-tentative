import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { WeekComponent } from './week.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';
import { Meal } from '../../core/types';

const meal = (id: string, dayKey: string, min: number | null, max: number | null): Meal =>
  ({ id, dayKey, createdAt: dayKey + 'T12:00:00.000Z', text: 'repas ' + id, kcalMin: min, kcalMax: max });

async function setup(meals: Meal[]) {
  const deps = await makeTestDeps(undefined, new Date(2026, 11, 3, 22, 0)); // jeudi 3 déc.
  for (const m of meals) await deps.db.addMeal(m);
  TestBed.configureTestingModule({ imports: [WeekComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const fixture = TestBed.createComponent(WeekComponent);
  const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
  await flush();
  return { root: fixture.nativeElement as HTMLElement, flush };
}

describe('WeekComponent', () => {
  it('semaine vide : message doux et aucun « 0 kcal »', async () => {
    const { root } = await setup([]);
    expect(root.textContent).toContain("Rien noté cette semaine, et ce n'est pas grave.");
    expect(root.textContent).not.toMatch(/0 kcal/);
  });
  it('semaine sans chiffres : même message doux', async () => {
    const { root } = await setup([meal('a', '2026-12-01', null, null)]);
    expect(root.textContent).toContain("Rien noté cette semaine");
    expect(root.textContent).not.toMatch(/kcal/);
  });
  it("l'accueil de la semaine montre la moyenne, aucun total par jour ; le détail d'un jour apparaît au toucher", async () => {
    const { root, flush } = await setup([
      meal('a', '2026-11-30', 1800, 2000), meal('b', '2026-12-02', 2000, 2200),
    ]);
    expect(root.textContent).toContain('environ 1 900 – 2 100 kcal');
    expect(root.textContent).not.toContain('1 800');
    expect(root.textContent).not.toContain('2 200');
    root.querySelector<HTMLElement>('.day-item')!.click();
    await flush();
    expect(root.querySelector('.day-detail')!.textContent).toContain('environ 1 800 – 2 000 kcal');
  });
  it('aucune couleur rouge ou verte, ni mot « objectif », « score », « série »', async () => {
    const { root } = await setup([meal('a', '2026-11-30', 1800, 2000)]);
    expect(root.textContent).not.toMatch(/objectif|score|série|streak/i);
    expect(readFileSync('src/styles.css', 'utf8')).not.toMatch(/\b(red|green|crimson|lime)\b|#f00|#0f0/i);
  });
});
