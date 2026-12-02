import { TestBed } from '@angular/core/testing';
import { BilanComponent } from './bilan.component';
import { DEPS } from '../../core/deps';
import { EMPTY_REVIEW } from '../../core/review/weekly';
import { makeTestDeps } from '../../testing/helpers';

async function setup(ask?: any, seed?: (d: any) => Promise<void>) {
  const deps = await makeTestDeps(ask);
  if (seed) await seed(deps);
  TestBed.configureTestingModule({ imports: [BilanComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const fixture = TestBed.createComponent(BilanComponent);
  const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
  await flush();
  return { deps, root: fixture.nativeElement as HTMLElement, flush };
}

describe('BilanComponent', () => {
  it("ne calcule ni n'affiche rien tant que la personne ne le demande pas", async () => {
    const { deps, root } = await setup();
    expect(deps.ask).not.toHaveBeenCalled();
    expect(root.querySelector('#review')).toBeNull();
    expect(root.querySelector('#show-review')).not.toBeNull();
  });

  it('affiche le bilan à la demande', async () => {
    const { root, flush } = await setup(async () => 'Une belle semaine, avec une longue marche.', async d => {
      await d.db.addWin({ id: 'w', dayKey: '2026-12-01', createdAt: '2026-12-01T20:00:00.000Z', text: 'Une longue marche' });
    });
    root.querySelector<HTMLButtonElement>('#show-review')!.click();
    await flush();
    expect(root.querySelector('#review')!.textContent).toContain('longue marche');
  });

  it('dit ce qui est envoyé au coach en ligne, et le texte du bilan est annoncé aux lecteurs d\'écran', async () => {
    const { root, flush } = await setup();
    expect(root.textContent).toMatch(/envoy/);
    expect(root.textContent).toMatch(/sans les repas/);
    root.querySelector<HTMLButtonElement>('#show-review')!.click();
    await flush();
    expect(root.querySelector('#review')!.getAttribute('aria-live')).toBe('polite');
  });

  it("rien de noté : la phrase douce, sans appeler l'IA", async () => {
    const { deps, root, flush } = await setup();
    root.querySelector<HTMLButtonElement>('#show-review')!.click();
    await flush();
    expect(root.querySelector('#review')!.textContent).toContain(EMPTY_REVIEW);
    expect(deps.ask).not.toHaveBeenCalled();
  });

  it("pendant le calcul, un signe discret (role=status) ; jamais de chiffre ni de compteur à l'écran", async () => {
    const { root, flush } = await setup(() => new Promise<string>(() => {}), async d => {
      await d.db.addWin({ id: 'w', dayKey: '2026-12-01', createdAt: '2026-12-01T20:00:00.000Z', text: 'Une marche' });
    });
    root.querySelector<HTMLButtonElement>('#show-review')!.click();
    await flush();
    expect(root.querySelector('#reviewing')!.getAttribute('role')).toBe('status');
    expect(root.textContent).not.toMatch(/\d|streak|série|record|objectif/i);
  });
});
