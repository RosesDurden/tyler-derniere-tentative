import { TestBed } from '@angular/core/testing';
import { MuscuComponent } from './muscu.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps, type } from '../../testing/helpers';
import { WorkoutSet } from '../../core/types';

const past = (id: string, dayKey: string, exercise: string, reps: number, weightKg: number | null): WorkoutSet =>
  ({ id, dayKey, createdAt: dayKey + 'T18:00:00.000Z', exercise, reps, weightKg });

async function setup(seed: WorkoutSet[] = [], prep?: (deps: any) => Promise<void>) {
  const deps = await makeTestDeps();
  if (prep) await prep(deps);
  for (const s of seed) await deps.db.addSet(s);
  TestBed.configureTestingModule({ imports: [MuscuComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const fixture = TestBed.createComponent(MuscuComponent);
  const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
  await flush();
  const root = fixture.nativeElement as HTMLElement;
  const click = async (sel: string) => { root.querySelector<HTMLElement>(sel)!.click(); await flush(); };
  const fill = async (ex: string, reps: string, kg: string) => {
    type(root.querySelector<HTMLInputElement>('#set-exercise')!, ex);
    type(root.querySelector<HTMLInputElement>('#set-reps')!, reps);
    type(root.querySelector<HTMLInputElement>('#set-weight')!, kg);
    await flush();
  };
  return { deps, root, flush, click, fill };
}

describe('MuscuComponent XP', () => {
  it('première série du jour : +25 XP, niveau et total affichés ; la suivante : +5', async () => {
    const { root, click, fill } = await setup();
    await fill('Squat', '8', '40');
    await click('#add-set');
    expect(root.querySelector('#xp-gain')!.textContent).toContain('+25 XP');
    expect(root.querySelector('#xp')!.textContent).toContain('Niveau 1');
    expect(root.querySelector('#xp')!.textContent).toContain('Premier pas');
    expect(root.querySelector('#xp')!.textContent).toContain('25 XP');
    expect(root.querySelector('#xp progress')).not.toBeNull();
    await fill('Squat', '8', '40');
    await click('#add-set');
    expect(root.querySelector('#xp-gain')!.textContent).toContain('+5 XP');
    expect(root.querySelector('#xp')!.textContent).toContain('30 XP');
  });

  it("supprimer une série ne fait jamais baisser l'XP", async () => {
    const { root, click, fill } = await setup();
    await fill('Squat', '8', '40');
    await click('#add-set');
    await click('.delete-set');
    expect(root.querySelector('#xp')!.textContent).toContain('25 XP');
  });

  it('interrupteur éteint : rien de visible, mais les gains sont gardés pour plus tard', async () => {
    const { deps, root, click, fill } = await setup([], async d => { await d.db.saveSettings({ showXp: false }); });
    await fill('Squat', '8', '40');
    await click('#add-set');
    expect(root.querySelector('#xp')).toBeNull();
    expect(root.querySelector('#xp-gain')).toBeNull();
    expect(root.textContent).not.toMatch(/XP/);
    expect((await deps.db.listXp('2026-12-01', '2026-12-01')).length).toBe(2);
  });

  it("plafond atteint : pas de « +0 XP », et rien de culpabilisant", async () => {
    const { root, click, fill } = await setup([], async d => {
      await d.db.addXp({ id: 'cap', dayKey: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', kind: 'session', points: 60 });
    });
    await fill('Squat', '8', '40');
    await click('#add-set');
    expect(root.querySelector('#xp-gain')).toBeNull();
    expect(root.querySelector('#xp')!.textContent).toContain('60 XP');
    expect(root.textContent).not.toMatch(/plafond|limite|atteint|trop/i);
  });

  it("aucune dette ni comparaison : pas de « XP restants », de manque, d'objectif ou de record", async () => {
    const { root, click, fill } = await setup();
    await fill('Squat', '8', '40');
    await click('#add-set');
    expect(root.querySelector('#xp')!.textContent).not.toMatch(/restant|manqu|perdu|objectif|record|série|streak|avant|demain/i);
  });
});

describe('MuscuComponent', () => {
  it("ajoute une série : elle apparaît sous son exercice, le champ répétitions se vide, l'exercice reste", async () => {
    const { deps, root, click, fill } = await setup();
    await fill('Squat', '8', '40');
    await click('#add-set');
    expect((await deps.db.listSets('2026-12-01', '2026-12-01')).length).toBe(1);
    expect(root.querySelector('#today-sets')!.textContent).toContain('Squat');
    expect(root.querySelector('#today-sets')!.textContent).toContain('8 × 40 kg');
    expect(root.querySelector<HTMLInputElement>('#set-reps')!.value).toBe('');
    expect(root.querySelector<HTMLInputElement>('#set-exercise')!.value).toBe('Squat');
  });

  it('une saisie incomplète ne casse rien : une phrase calme, rien enregistré', async () => {
    const { deps, root, click, fill } = await setup();
    await fill('Squat', '', '40');
    await click('#add-set');
    expect(await deps.db.listSets('2026-12-01', '2026-12-01')).toEqual([]);
    expect(root.querySelector('#set-hint')!.textContent).toMatch(/répétitions/);
    expect(root.querySelector('#set-hint')!.textContent).not.toMatch(/erreur|invalide|raté|faute|mal/i);
  });

  it('supprime une série', async () => {
    const { deps, root, click, fill } = await setup();
    await fill('Squat', '8', '40');
    await click('#add-set');
    await click('.delete-set');
    expect(await deps.db.listSets('2026-12-01', '2026-12-01')).toEqual([]);
    expect(root.querySelector('.set-item')).toBeNull();
  });

  it('« La dernière fois » : les séries du dernier jour passé, sans comparaison ni jugement', async () => {
    const { root, fill } = await setup([past('a', '2026-11-27', 'Squat', 8, 40), past('b', '2026-11-27', 'Squat', 8, 42.5)]);
    expect(root.querySelector('#last-time')).toBeNull();
    await fill('squat', '', '');
    const t = root.querySelector('#last-time')!.textContent!;
    expect(t).toContain('La dernière fois');
    expect(t).toContain('8 × 40 kg');
    expect(t).toContain('8 × 42,5 kg');
    expect(t).not.toMatch(/mieux|moins|plus que|record|progr|objectif/i);
  });

  it('séances passées : jours et exercices, détail au toucher', async () => {
    const { root, click } = await setup([past('a', '2026-11-27', 'Squat', 8, 40), past('b', '2026-11-27', 'Tractions', 5, null)]);
    const day = root.querySelector('.past-day')!;
    expect(day.textContent).toContain('Squat');
    expect(day.textContent).toContain('Tractions');
    expect(root.querySelector('.past-detail')).toBeNull();
    await click('.past-day');
    expect(root.querySelector('.past-detail')!.textContent).toContain('5 répétitions');
  });

  it("suggère les exercices déjà faits (liste de saisie)", async () => {
    const { root } = await setup([past('a', '2026-11-27', 'Squat', 8, 40)]);
    const options = [...root.querySelectorAll('#exercise-names option')].map(o => (o as HTMLOptionElement).value);
    expect(options).toEqual(['Squat']);
  });

  it("aucun compteur, record, série ou objectif nulle part à l'écran", async () => {
    const { root, click, fill } = await setup([past('a', '2026-11-27', 'Squat', 8, 40)]);
    await fill('Squat', '10', '50');
    await click('#add-set');
    expect(root.textContent).not.toMatch(/record|objectif|streak|bravo|félicit|cette semaine|séances? (cette|par)|\d+ séances/i);
  });

  it("un double toucher n'ajoute qu'une série", async () => {
    const { deps, root, flush, fill } = await setup();
    await fill('Squat', '8', '40');
    root.querySelector<HTMLButtonElement>('#add-set')!.click();
    root.querySelector<HTMLButtonElement>('#add-set')!.click();
    await flush();
    expect((await deps.db.listSets('2026-12-01', '2026-12-01')).length).toBe(1);
  });

  it("accessibilité : l'aide est annoncée, les séances se déplient avec aria-expanded, Supprimer nomme la série", async () => {
    const { root, click, fill } = await setup([past('a', '2026-11-27', 'Squat', 8, 40)]);
    expect(root.querySelector('.past-day')!.getAttribute('aria-expanded')).toBe('false');
    await click('.past-day');
    expect(root.querySelector('.past-day')!.getAttribute('aria-expanded')).toBe('true');
    await fill('Squat', '', '');
    await click('#add-set');
    expect(root.querySelector('#set-hint')!.getAttribute('role')).toBe('status');
    await fill('Squat', '5', '');
    await click('#add-set');
    expect(root.querySelector('.delete-set')!.getAttribute('aria-label')).toContain('Squat');
  });

  it('accessibilité : champs étiquetés', async () => {
    const { root } = await setup();
    for (const id of ['#set-exercise', '#set-reps', '#set-weight']) expect(root.querySelector(id)!.getAttribute('aria-label')).toBeTruthy();
  });
});

describe('MuscuComponent repos et idée', () => {
  it('après une série, le minuteur de repos démarre (90 s) et peut être passé', async () => {
    const { root, click, fill } = await setup();
    expect(root.querySelector('#rest-timer')).toBeNull();
    await fill('Squat', '8', '40');
    await click('#add-set');
    expect(root.querySelector('#rest-timer')!.textContent).toContain('1:3');
    await click('#rest-skip');
    expect(root.querySelector('#rest-timer')).toBeNull();
  });

  it('on peut choisir la durée du repos', async () => {
    const { root, click, fill } = await setup();
    await fill('Squat', '8', '40');
    await click('#add-set');
    const choices = root.querySelectorAll<HTMLElement>('.rest-choice');
    expect(choices.length).toBe(4);
    choices[3].click();
    await new Promise(r => setTimeout(r, 40));
    expect(root.querySelector('#rest-timer')!.textContent).toMatch(/Repos : (3:00|2:59)/);
  });

  it("l'idée du jour n'apparaît que sur demande, avec une porte de sortie", async () => {
    const { root, click, fill } = await setup([past('p1', '2026-11-30', 'Squat', 8, 40)]);
    await fill('Squat', '', '');
    expect(root.querySelector('#idea-text')).toBeNull();
    await click('#idea');
    expect(root.querySelector('#idea-text')!.textContent).toMatch(/c'est très bien aussi/);
  });

  it("pas de bouton d'idée sans historique", async () => {
    const { root, fill } = await setup();
    await fill('Squat', '', '');
    expect(root.querySelector('#idea')).toBeNull();
  });
});
