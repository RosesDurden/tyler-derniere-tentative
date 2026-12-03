import { TestBed } from '@angular/core/testing';
import { BienComponent } from './bien.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps, type } from '../../testing/helpers';

async function setup() {
  const deps = await makeTestDeps();
  TestBed.configureTestingModule({ imports: [BienComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const fixture = TestBed.createComponent(BienComponent);
  const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
  await flush();
  const root = fixture.nativeElement as HTMLElement;
  const click = async (sel: string) => { root.querySelector<HTMLElement>(sel)!.click(); await flush(); };
  return { deps, root, flush, click };
}

describe('BienComponent', () => {
  it('note une chose qui va bien : elle apparaît dans la liste et le champ se vide', async () => {
    const { deps, root, click } = await setup();
    type(root.querySelector<HTMLTextAreaElement>('#win-text')!, "J'ai marché dehors ce midi");
    await click('#add-win');
    expect((await deps.db.listRecentWins(5)).map(w => w.text)).toEqual(["J'ai marché dehors ce midi"]);
    expect(root.querySelector('.win-item')!.textContent).toContain("J'ai marché dehors ce midi");
    expect(root.querySelector<HTMLTextAreaElement>('#win-text')!.value).toBe('');
  });

  it("un champ vide n'enregistre rien et ne reproche rien", async () => {
    const { deps, root, click } = await setup();
    await click('#add-win');
    expect(await deps.db.listRecentWins(5)).toEqual([]);
    expect(root.textContent).not.toMatch(/erreur|obligatoire|invalide|doit/i);
  });

  it('supprime une victoire', async () => {
    const { deps, root, click } = await setup();
    type(root.querySelector<HTMLTextAreaElement>('#win-text')!, 'Un bon repas avec des amis');
    await click('#add-win');
    await click('.delete-win');
    expect(await deps.db.listRecentWins(5)).toEqual([]);
    expect(root.querySelector('.win-item')).toBeNull();
  });

  it("noter une chose qui va bien rapporte de l'XP, sans rien en afficher sur cet écran", async () => {
    const { deps, root, click } = await setup();
    type(root.querySelector<HTMLTextAreaElement>('#win-text')!, 'Une marche');
    await click('#add-win');
    expect((await deps.db.listXp('2026-12-01', '2026-12-01')).map(e => [e.kind, e.points])).toEqual([['win', 15]]);
    expect(root.textContent).not.toMatch(/XP|niveau/i);
  });

  it('limite la longueur à 280 caractères sans rien reprocher', async () => {
    const { root } = await setup();
    expect(root.querySelector('#win-text')!.getAttribute('maxlength')).toBe('280');
  });

  it("un double toucher n'enregistre qu'une fois", async () => {
    const { deps, root, flush } = await setup();
    type(root.querySelector<HTMLTextAreaElement>('#win-text')!, 'Une marche');
    root.querySelector<HTMLButtonElement>('#add-win')!.click();
    root.querySelector<HTMLButtonElement>('#add-win')!.click();
    await flush();
    expect((await deps.db.listRecentWins(5)).length).toBe(1);
  });

  it('dit simplement ce qui quitte le téléphone ; le bouton Supprimer nomme la victoire', async () => {
    const { root, click } = await setup();
    expect(root.textContent).toMatch(/envoy/);
    type(root.querySelector<HTMLTextAreaElement>('#win-text')!, 'Une marche');
    await click('#add-win');
    expect(root.querySelector('.delete-win')!.getAttribute('aria-label')).toContain('Une marche');
  });

  it("aucun compteur ni série à l'écran, champ étiqueté", async () => {
    const { root, click } = await setup();
    type(root.querySelector<HTMLTextAreaElement>('#win-text')!, 'a');
    await click('#add-win');
    expect(root.textContent!.replace(/280/g, '')).not.toMatch(/\d|streak|série|record|objectif|bravo/i);
    expect(root.querySelector('#win-text')!.getAttribute('aria-label')).toBeTruthy();
  });
});
