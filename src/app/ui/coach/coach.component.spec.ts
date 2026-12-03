import { TestBed } from '@angular/core/testing';
import { CoachComponent } from './coach.component';
import { DEPS } from '../../core/deps';
import { AiError } from '../../core/ai/client';
import { FALLBACK_COACH_MESSAGES, STATIC_OPENING, VOICES } from '../../core/coach/guardrails';
import { MODEL_LIGHT } from '../../core/ai/client';
import { makeTestDeps, type } from '../../testing/helpers';

async function setup(ask?: any, seed?: (deps: any) => Promise<void>) {
  const deps = await makeTestDeps(ask);
  if (seed) await seed(deps);
  TestBed.configureTestingModule({ imports: [CoachComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const fixture = TestBed.createComponent(CoachComponent);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
  return { deps, root, flush };
}

const winAt = (id: string, text: string) => ({ id, dayKey: '2026-11-2' + id, createdAt: `2026-11-2${id}T20:00:00.000Z`, text });

describe('CoachComponent', () => {
  it("rappelle une victoire passée, avec « Une autre », sans rien exiger", async () => {
    const { root, flush } = await setup(undefined, async d => { await d.db.addWin(winAt('1', 'Une longue marche')); await d.db.addWin(winAt('2', 'Appelé une amie')); });
    await flush();
    const first = root.querySelector('#remembered')!.textContent!;
    expect(first).toContain('Un jour, tu avais noté');
    expect(first).toMatch(/Une longue marche|Appelé une amie/);
    root.querySelector<HTMLButtonElement>('#another-win')!.click();
    await flush();
    expect(root.querySelector('#remembered')!.textContent).not.toBe(first);
  });

  it("le rappel de victoire disparaît pendant une crise", async () => {
    const { root, flush } = await setup(undefined, async d => { await d.db.addWin(winAt('1', 'Une longue marche')); });
    await flush();
    expect(root.querySelector('#remembered')).not.toBeNull();
    type(root.querySelector<HTMLTextAreaElement>('#coach-input')!, 'je veux mourir');
    root.querySelector<HTMLButtonElement>('#send')!.click();
    await flush();
    expect(root.querySelector('#crisis-card')).not.toBeNull();
    expect(root.querySelector('#remembered')).toBeNull();
  });

  it("jamais rappelées : victoires de nourriture, de jugement, de crise, ni celles d'aujourd'hui", async () => {
    const { root, flush } = await setup(undefined, async d => {
      await d.db.addWin(winAt('1', 'Une journée sans craquer'));
      await d.db.addWin(winAt('2', 'Un bon repas léger'));
      await d.db.addWin(winAt('3', "Pas pensé à mourir"));
      await d.db.addWin({ id: 't', dayKey: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', text: "Une marche ce matin" });
    });
    await flush();
    expect(root.querySelector('#remembered')).toBeNull();
  });

  it("rien à rappeler quand le journal est vide ; une seule victoire : pas de bouton « Une autre »", async () => {
    const empty = await setup();
    await empty.flush();
    expect(empty.root.querySelector('#remembered')).toBeNull();
    TestBed.resetTestingModule();
    const one = await setup(undefined, async d => { await d.db.addWin(winAt('1', 'Une longue marche')); });
    await one.flush();
    expect(one.root.querySelector('#remembered')).not.toBeNull();
    expect(one.root.querySelector('#another-win')).toBeNull();
  });

  it("affiche tout de suite STATIC_OPENING, « Reste avec moi » et le lien d'aide, sans attendre l'IA", async () => {
    const { root } = await setup(() => new Promise<string>(() => {}));
    expect(root.textContent).toContain(STATIC_OPENING);
    expect(root.querySelector('#stay-with-me')).not.toBeNull();
    expect(root.querySelector('a[href="tel:3114"]')).not.toBeNull();
  });

  it("quand le coach en ligne n'est pas joignable, une ligne discrète renvoie vers les Réglages", async () => {
    const { root, flush } = await setup(async () => { throw new AiError('auth'); });
    expect(root.querySelector('#offline-note')).toBeNull();
    root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await flush();
    expect(root.querySelector('#offline-note')!.textContent).toContain('Réglages');
    expect(root.querySelector('#offline-note')!.textContent).not.toMatch(/erreur|échec|raté/i);
  });

  it("pas de mention quand le coach répond normalement", async () => {
    const { root, flush } = await setup();
    root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await flush();
    expect(root.querySelector('#offline-note')).toBeNull();
  });

  it('le bouton de retour choisi est visible (aria-pressed) après un toucher', async () => {
    const { root, flush } = await setup();
    root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await flush();
    const helped = root.querySelector<HTMLButtonElement>('.feedback-helped')!;
    expect(helped.getAttribute('aria-pressed')).toBe('false');
    helped.click();
    await flush();
    expect(root.querySelector('.feedback-helped')!.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('.feedback-annoyed')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('accessibilité : champ étiqueté, réponses annoncées', async () => {
    const { root } = await setup();
    expect(root.querySelector('#coach-input')!.getAttribute('aria-label')).toBeTruthy();
    expect(root.querySelector('[aria-live="polite"]')).not.toBeNull();
  });

  it("la mémoire n'est résumée qu'une fois par échange, même si l'app passe plusieurs fois en arrière-plan", async () => {
    const { deps, root, flush } = await setup();
    root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await flush();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    const light = deps.ask.mock.calls.filter((c: any) => c[0].model === MODEL_LIGHT);
    expect(light.length).toBe(1);
  });

  it("pas de boutons de retour sur un message de repli (ils n'apprennent rien au coach)", async () => {
    const { root, flush } = await setup(async () => { throw new AiError('network'); });
    root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await flush();
    expect(root.querySelector('.feedback')).toBeNull();
  });

  it('« Reste avec moi » envoie le texte silencieux et affiche la réponse', async () => {
    const { deps, root, flush } = await setup();
    root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await flush();
    expect(deps.ask.mock.calls[0][0].messages.at(-1).content).toContain("pas de mots");
    expect(root.textContent).toContain('Je suis là.');
  });

  it("« Reste avec moi » affiche le repli doux si l'IA échoue (jamais un écran vide)", async () => {
    const { root, flush } = await setup(async () => { throw new AiError('network'); });
    root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await flush();
    expect(FALLBACK_COACH_MESSAGES.some(m => root.textContent!.includes(m))).toBe(true);
    expect(root.querySelector('a[href="tel:3114"]')).not.toBeNull();
  });

  it("un message de détresse fait apparaître la carte d'aide", async () => {
    const { root, flush } = await setup();
    expect(root.querySelector('#crisis-card')).toBeNull();
    type(root.querySelector<HTMLTextAreaElement>('#coach-input')!, 'JE VEUX MOURIR');
    root.querySelector<HTMLButtonElement>('#send')!.click();
    await flush();
    expect(root.querySelector('#crisis-card')).not.toBeNull();
  });

  it('envoyer vide ne fait rien ; le champ est vidé après envoi', async () => {
    const { deps, root, flush } = await setup();
    root.querySelector<HTMLButtonElement>('#send')!.click();
    await flush();
    expect(deps.ask).not.toHaveBeenCalled();
    const input = root.querySelector<HTMLTextAreaElement>('#coach-input')!;
    type(input, 'bonsoir');
    root.querySelector<HTMLButtonElement>('#send')!.click();
    await flush();
    expect(input.value).toBe('');
  });

  it('« Plus doucement » repasse en voix douce pour la suite de la séance, en un seul toucher', async () => {
    const { deps, root, flush } = await setup();
    await deps.db.saveSettings({ voice: 'tyler' });
    type(root.querySelector<HTMLTextAreaElement>('#coach-input')!, 'salut');
    root.querySelector<HTMLButtonElement>('#send')!.click();
    await flush();
    expect(deps.ask.mock.calls[0][0].system).toContain(VOICES.tyler.style);
    root.querySelector<HTMLButtonElement>('#softer')!.click();
    await flush();
    expect(deps.ask.mock.calls[1][0].system).toContain(VOICES.doux.style);
    expect(deps.ask.mock.calls[1][0].system).not.toContain(VOICES.tyler.style);
    type(root.querySelector<HTMLTextAreaElement>('#coach-input')!, 'encore');
    root.querySelector<HTMLButtonElement>('#send')!.click();
    await flush();
    expect(deps.ask.mock.calls[2][0].system).not.toContain(VOICES.tyler.style);
  });
});

describe('CoachComponent — retours et mémoire', () => {
  async function chat() {
    const ctx = await setup();
    ctx.root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await ctx.flush();
    return ctx;
  }
  it("les boutons « Ça m'a aidé » / « Ça m'a énervé » enregistrent le retour, et un second appui le change", async () => {
    const { deps, root, flush } = await chat();
    const coachId = (await deps.db.listSessionMessages(deps.ask.mock.calls.length ? (await (async () => {
      return (await deps.db.exportAll()).messages[0].sessionId; })()) : ''))[1].id;
    root.querySelector<HTMLButtonElement>('.feedback-helped')!.click();
    await flush();
    expect((await deps.db.exportAll()).messages.find(m => m.id === coachId)!.feedback).toBe('helped');
    root.querySelector<HTMLButtonElement>('.feedback-annoyed')!.click();
    await flush();
    expect((await deps.db.exportAll()).messages.find(m => m.id === coachId)!.feedback).toBe('annoyed');
  });
  it('quitter l\'écran déclenche updateMemory une seule fois par session', async () => {
    const ctx = await setup();
    ctx.root.querySelector<HTMLButtonElement>('#stay-with-me')!.click();
    await ctx.flush();
    const before = ctx.deps.ask.mock.calls.length;
    document.dispatchEvent(new Event('visibilitychange')); // pas caché : rien
    TestBed.resetTestingModule(); // détruit le composant
    await new Promise(r => setTimeout(r, 80));
    const memoryCalls = ctx.deps.ask.mock.calls.slice(before).filter(c => c[0].model === 'claude-haiku-5-5');
    expect(memoryCalls.length).toBe(1);
  });
  it("ne met pas la mémoire à jour si la personne n'a rien écrit", async () => {
    const ctx = await setup();
    TestBed.resetTestingModule();
    await new Promise(r => setTimeout(r, 50));
    expect(ctx.deps.ask).not.toHaveBeenCalled();
  });
});
