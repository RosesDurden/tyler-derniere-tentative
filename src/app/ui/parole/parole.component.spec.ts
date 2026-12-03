import { TestBed } from '@angular/core/testing';
import { ParoleComponent } from './parole.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';
import { QUOTES } from '../../core/quotes';

async function setup(voice?: string) {
  const deps = await makeTestDeps();
  if (voice) await deps.db.saveSettings({ voice } as any);
  TestBed.configureTestingModule({ imports: [ParoleComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const f = TestBed.createComponent(ParoleComponent);
  const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
  await flush();
  const root = f.nativeElement as HTMLElement;
  return { root, flush, click: async (s: string) => { root.querySelector<HTMLElement>(s)!.click(); await flush(); } };
}

describe('ParoleComponent', () => {
  it('affiche une phrase de la voix choisie dans Réglages, avec son emblème dessiné', async () => {
    const { root } = await setup('tyler');
    expect(QUOTES.tyler).toContain(root.querySelector('#quote')!.textContent!.trim());
    expect(root.querySelector('#emblem svg')).not.toBeNull();
  });
  it('« Une autre » change la phrase ; on peut essayer une autre voix', async () => {
    const { root, click } = await setup('batman');
    const first = root.querySelector('#quote')!.textContent;
    await click('#another');
    expect(root.querySelector('#quote')!.textContent).not.toBe(first);
    await click('.voice-choice[data-voice="bateman"]');
    expect(QUOTES.bateman).toContain(root.querySelector('#quote')!.textContent!.trim());
  });
  it("n'utilise aucune image de film ou d'acteur", async () => {
    const { root } = await setup();
    expect(root.querySelectorAll('img').length).toBe(0);
  });
});
