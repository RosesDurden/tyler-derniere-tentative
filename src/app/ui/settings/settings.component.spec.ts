import { TestBed, ComponentFixture } from '@angular/core/testing';
import { SettingsComponent, describeAiError, backupFilename } from './settings.component';
import { DEPS } from '../../core/deps';
import { AiError } from '../../core/ai/client';
import { makeTestDeps, type } from '../../testing/helpers';

async function setup(storagePersist: boolean | undefined = true) {
  vi.stubGlobal('navigator', storagePersist === undefined ? {} : { storage: { persist: () => Promise.resolve(storagePersist) } });
  const deps = await makeTestDeps();
  TestBed.configureTestingModule({ imports: [SettingsComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const fixture: ComponentFixture<SettingsComponent> = TestBed.createComponent(SettingsComponent);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
  await flush();
  return { deps, fixture, root, flush };
}
afterEach(() => vi.unstubAllGlobals());

describe('SettingsComponent XP', () => {
  it("l'interrupteur d'XP est allumé par défaut et se coupe d'un toucher", async () => {
    const { deps, root, flush } = await setup();
    const box = root.querySelector<HTMLInputElement>('#show-xp')!;
    expect(box.checked).toBe(true);
    expect(box.getAttribute('aria-label') ?? root.querySelector('label[for="show-xp"]')?.textContent).toBeTruthy();
    box.click();
    await flush();
    expect((await deps.db.getSettings()).showXp).toBe(false);
  });
});

describe('SettingsComponent', () => {
  it("l'adresse du fichier exporté n'est révoquée qu'après un délai (Safari annule sinon le téléchargement)", async () => {
    const revoke = vi.fn();
    (URL as any).createObjectURL = () => 'blob:x';
    (URL as any).revokeObjectURL = revoke;
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const timers = vi.spyOn(globalThis, 'setTimeout');
    const { root, flush } = await setup();
    root.querySelector<HTMLButtonElement>('#export')!.click();
    await flush();
    expect(click).toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
    const delayed = timers.mock.calls.find(c => typeof c[1] === 'number' && c[1] >= 5000);
    expect(delayed).toBeDefined();
    (delayed![0] as () => void)();
    expect(revoke).toHaveBeenCalledWith('blob:x');
    click.mockRestore();
    timers.mockRestore();
  });

  it('accessibilité : chaque champ a une étiquette', async () => {
    const { root } = await setup();
    for (const id of ['#api-key', '#voice', '#reminder-time'])
      expect(root.querySelector(id)!.getAttribute('aria-label')).toBeTruthy();
  });

  it("enregistre la clé puis ne l'affiche plus que masquée", async () => {
    const { deps, root, flush } = await setup();
    type(root.querySelector<HTMLInputElement>('#api-key')!, 'sk-ant-1234');
    root.querySelector<HTMLButtonElement>('#save-key')!.click();
    await flush();
    expect((await deps.db.getSettings()).apiKey).toBe('sk-ant-1234');
    expect(root.querySelector<HTMLInputElement>('#api-key')!.value).toBe('');
    expect(root.textContent).toContain('Clé enregistrée (…1234)');
    expect(root.textContent).not.toContain('sk-ant-1234');
  });

  it('le champ clé est un champ mot de passe sans autocomplétion', async () => {
    const { root } = await setup();
    const input = root.querySelector<HTMLInputElement>('#api-key')!;
    expect(input.type).toBe('password');
    expect(input.getAttribute('autocomplete')).toBe('off');
  });

  it('"Tester la connexion" appelle MODEL_LIGHT et dit "Ça fonctionne"', async () => {
    const { deps, root, flush } = await setup();
    root.querySelector<HTMLButtonElement>('#test-connection')!.click();
    await flush();
    const req = deps.ask.mock.calls[0][0];
    expect(req.model).toBe('claude-haiku-5-5');
    expect(req.maxTokens).toBe(10);
    expect(root.textContent).toContain('Ça fonctionne');
  });

  it('"Tester la connexion" affiche la description de l\'erreur', async () => {
    const { deps, root, flush } = await setup();
    deps.ask.mockRejectedValue(new AiError('auth'));
    root.querySelector<HTMLButtonElement>('#test-connection')!.click();
    await flush();
    expect(root.textContent).toContain('La clé est refusée.');
  });

  it.each([
    ['no-key', 'Aucune clé enregistrée.'], ['auth', 'La clé est refusée.'],
    ['network', 'Pas de connexion internet.'], ['rate', 'Trop de demandes, réessaie dans un moment.'],
    ['server', 'Le service est en panne, réessaie plus tard.'], ['bad-response', 'Réponse inattendue du service.'],
  ])('describeAiError(%s)', (k, t) => expect(describeAiError(k as any)).toBe(t));

  it('backupFilename', () => expect(backupFilename(new Date(2026, 11, 1))).toBe('compagnon-2026-12-01.json'));

  it('affiche "Stockage protégé" quand le navigateur accepte', async () => {
    const { root } = await setup(true);
    expect(root.textContent).toContain('Stockage protégé');
  });
  it('affiche "Stockage non protégé : pense à exporter" sinon', async () => {
    const { root } = await setup(false);
    expect(root.textContent).toContain('Stockage non protégé : pense à exporter');
  });

  it('le choix de la voix est enregistré, Batman par défaut', async () => {
    const { deps, root, flush } = await setup();
    const select = root.querySelector<HTMLSelectElement>('#voice')!;
    expect(select.value).toBe('batman');
    expect(Array.from(select.options).map(o => o.textContent?.trim())).toEqual(['Doux', 'Batman', 'Tyler Durden', 'Patrick Bateman']);
    select.value = 'tyler';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect((await deps.db.getSettings()).voice).toBe('tyler');
  });

  it("l'export télécharge un fichier JSON sans la clé", async () => {
    const { deps, root, flush } = await setup();
    await deps.db.saveSettings({ apiKey: 'sk-secret' });
    let blob: Blob | null = null;
    (URL as any).createObjectURL = (b: Blob) => { blob = b; return 'blob:x'; };
    (URL as any).revokeObjectURL = () => {};
    const clicks: string[] = [];
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { clicks.push(this.download); };
    root.querySelector<HTMLButtonElement>('#export')!.click();
    await flush();
    HTMLAnchorElement.prototype.click = orig;
    expect(clicks[0]).toBe('compagnon-2026-12-01.json');
    expect(await blob!.text()).not.toContain('sk-secret');
  });

  it("l'import demande confirmation puis remplace les données", async () => {
    const { deps, root, flush } = await setup();
    await deps.db.addMeal({ id: 'old', dayKey: '2026-12-01', createdAt: 'x', text: 'old', kcalMin: null, kcalMax: null });
    const backup = { version: 1, exportedAt: 'x', reminderTime: null, voice: 'doux', messages: [], meals: [], memory: null };
    const file = new File([JSON.stringify(backup)], 'b.json', { type: 'application/json' });
    vi.stubGlobal('confirm', () => false);
    const input = root.querySelector<HTMLInputElement>('#import')!;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect((await deps.db.listMeals('2026-12-01', '2026-12-01')).length).toBe(1); // refusé
    vi.stubGlobal('confirm', () => true);
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect((await deps.db.listMeals('2026-12-01', '2026-12-01')).length).toBe(0);
  });
});

describe('SettingsComponent — mémoire du coach', () => {
  it('affiche le résumé en lecture seule et « Effacer » le vide', async () => {
    const deps = await makeTestDeps();
    await deps.db.saveMemory('Aime marcher le soir.', deps.now());
    TestBed.configureTestingModule({ imports: [SettingsComponent], providers: [{ provide: DEPS, useValue: deps }] });
    const fixture = TestBed.createComponent(SettingsComponent);
    const wait = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
    await wait();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Ce dont le coach se souvient');
    expect(root.textContent).toContain('Aime marcher le soir.');
    root.querySelector<HTMLButtonElement>('#clear-memory')!.click();
    await wait();
    expect(await deps.db.getMemory()).toBeNull();
    expect(root.textContent).not.toContain('Aime marcher le soir.');
  });
});

describe('SettingsComponent clé des images', () => {
  it("enregistre la clé des images à part, l'affiche masquée, la vide du champ", async () => {
    const { deps, root, flush } = await setup();
    const box = root.querySelector<HTMLInputElement>('#image-key')!;
    expect(box.type).toBe('password');
    type(box, 'sk-image-1234'); await flush();
    root.querySelector<HTMLElement>('#save-image-key')!.click(); await flush();
    expect((await deps.db.getSettings()).imageKey).toBe('sk-image-1234');
    expect((await deps.db.getSettings()).apiKey).toBeNull();
    expect(box.value).toBe('');
    expect(root.querySelector('#image-key-saved')!.textContent).toContain('1234');
    expect(root.textContent).not.toContain('sk-image-1234');
  });
});

describe('SettingsComponent synchronisation', () => {
  const settled = async (root: HTMLElement, flush: () => Promise<void>) => {
    for (let i = 0; i < 100 && (root.querySelector('#sync-msg')?.textContent ?? '…') === '…'; i++) await flush();
  };
  function fakeGithub() {
    let stored = '';
    return (async (url: string, init: RequestInit = {}) => {
      const path = url.replace('https://api.github.com', ''); const method = init.method ?? 'GET';
      const json = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st });
      if (method === 'POST') { stored = JSON.parse(init.body as string).files['compagnon.enc.json'].content; return json({ id: 'g1' }, 201); }
      if (method === 'GET' && path.startsWith('/gists?')) return json(stored ? [{ id: 'g1', files: { 'compagnon.enc.json': {} } }] : []);
      if (method === 'GET') return json({ id: 'g1', files: { 'compagnon.enc.json': { content: stored } } });
      return json({}, 500);
    }) as unknown as typeof fetch;
  }
  it("enregistre le jeton, envoie, puis récupère après confirmation ; message calme si le mot de passe est faux", async () => {
    const { deps, fixture, root, flush } = await setup();
    fixture.componentInstance.syncFetch = fakeGithub();
    await deps.db.saveSettings({ apiKey: 'sk-secret' });
    type(root.querySelector<HTMLInputElement>('#sync-token')!, 'ghp_x'); await flush();
    root.querySelector<HTMLElement>('#sync-save-token')!.click(); await flush();
    expect(root.querySelector('#sync-token-saved')).not.toBeNull();
    expect((await deps.db.getSettings()).syncToken).toBe('ghp_x');
    type(root.querySelector<HTMLInputElement>('#sync-pass')!, 'mot de passe solide'); await flush();
    root.querySelector<HTMLElement>('#sync-push')!.click(); await flush(); await settled(root, flush);
    expect(root.querySelector('#sync-msg')!.textContent).toContain('Envoyé');
    await deps.db.saveSettings({ apiKey: 'sk-changed' });
    root.querySelector<HTMLElement>('#sync-pull')!.click(); await flush();
    expect(root.querySelector('#sync-pull-box')).not.toBeNull();
    expect((await deps.db.getSettings()).apiKey).toBe('sk-changed');
    root.querySelector<HTMLElement>('#sync-pull-confirm')!.click(); await flush(); await settled(root, flush);
    expect(root.querySelector('#sync-msg')!.textContent).toContain('récupérées');
    expect((await deps.db.getSettings()).apiKey).toBe('sk-secret');
    type(root.querySelector<HTMLInputElement>('#sync-pass')!, 'un autre mot de passe'); await flush();
    root.querySelector<HTMLElement>('#sync-pull')!.click(); await flush();
    root.querySelector<HTMLElement>('#sync-pull-confirm')!.click(); await flush(); await settled(root, flush);
    expect(root.querySelector('#sync-msg')!.textContent).toContain('Rien n');
  });
  it("le jeton GitHub ne figure pas dans l'export de sauvegarde", async () => {
    const { deps } = await setup();
    await deps.db.saveSettings({ syncToken: 'ghp_secret' });
    expect(JSON.stringify(await deps.db.exportAll())).not.toContain('ghp_secret');
  });
});

describe('SettingsComponent regroupement', () => {
  it("clés, sauvegarde et synchronisation sont réunies sous une seule rubrique", async () => {
    const { root } = await setup();
    const g = root.querySelector('#keys-and-backups')!;
    for (const sel of ['#api-key', '#image-key', '#export', '#import', '#sync-token', '#sync-push']) expect(g.querySelector(sel)).not.toBeNull();
    expect(g.querySelector('h2')!.textContent).toContain('Clés, sauvegardes, synchronisation');
  });

  it("la synchronisation automatique est désactivée par défaut et s'active d'un toucher", async () => {
    const { deps, root, flush } = await setup();
    const box = root.querySelector<HTMLInputElement>('#sync-auto')!;
    expect(box.checked).toBe(false);
    box.click(); await flush();
    expect((await deps.db.getSettings()).syncAuto).toBe(true);
  });

  it('les fourchettes de repères se modifient, se valident et se retiennent', async () => {
    const { deps, root, flush } = await setup();
    expect(root.querySelector<HTMLInputElement>('#t-kcal-min')!.value).toBe('2000');
    type(root.querySelector<HTMLInputElement>('#t-carbs-max')!, '230');
    root.querySelector<HTMLElement>('#save-targets')!.click(); await flush();
    expect((await deps.db.getSettings()).targets!.carbs).toEqual({ min: 200, max: 230 });
    type(root.querySelector<HTMLInputElement>('#t-carbs-min')!, '300');
    root.querySelector<HTMLElement>('#save-targets')!.click(); await flush();
    expect(root.querySelector('#targets-msg')!.textContent).toContain('minimum');
    expect((await deps.db.getSettings()).targets!.carbs.min).toBe(200);
  });
});
