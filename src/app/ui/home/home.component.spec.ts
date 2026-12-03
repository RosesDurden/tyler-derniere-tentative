import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomeComponent } from './home.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';
import { pushSync } from '../../core/sync/gist';

describe('HomeComponent', () => {
  it('le bouton mène au coach', async () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([]), { provide: DEPS, useValue: await makeTestDeps() }] });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    const a = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('#help-tonight')!;
    expect(a.textContent?.trim()).toBe('Ça ne va pas ce soir');
    expect(a.getAttribute('href')).toBe('#/coach');
  });

  it('les liens mènent aux écrans, dont Muscu', async () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([]), { provide: DEPS, useValue: await makeTestDeps() }] });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    const hrefs = [...(fixture.nativeElement as HTMLElement).querySelectorAll('nav a')].map(a => a.getAttribute('href'));
    expect(hrefs).toContain('#/muscu');
    expect(hrefs).toContain('#/bien');
    expect(hrefs).toContain('#/bilan');
  });

  it("chaque tuile du menu a une icône décorative et un libellé ; l'aide immédiate reste un lien d'appel", async () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([]), { provide: DEPS, useValue: await makeTestDeps() }] });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const tiles = [...root.querySelectorAll('nav a')];
    expect(tiles.length).toBe(10);
    for (const t of tiles) {
      expect(t.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
      expect(t.textContent!.trim().length).toBeGreaterThan(2);
    }
    expect(root.querySelector('#need-help-now')!.getAttribute('href')).toBe('tel:3114');
    expect(root.querySelector('.hero-sub')!.textContent).toContain('Je suis là');
  });

  it("ne montre aucun chiffre sur l'accueil", async () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([]), { provide: DEPS, useValue: await makeTestDeps() }] });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toMatch(/\d/);
  });

  describe('synchroniser', () => {
    function fakeGithub() {
      let stored = '';
      return (async (url: string, init: RequestInit = {}) => {
        const path = url.replace('https://api.github.com', ''); const method = init.method ?? 'GET';
        const json = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st });
        if (method === 'POST') { stored = JSON.parse(init.body as string).files['compagnon.enc.json'].content; return json({ id: 'g1' }, 201); }
        if (method === 'PATCH') { stored = JSON.parse(init.body as string).files['compagnon.enc.json'].content; return json({ id: 'g1' }); }
        if (method === 'GET' && path.startsWith('/gists?')) return json(stored ? [{ id: 'g1', files: { 'compagnon.enc.json': {} } }] : []);
        return json({ id: 'g1', files: { 'compagnon.enc.json': { content: stored } } });
      }) as unknown as typeof fetch;
    }
    async function mount(settings: any = {}, fx: typeof fetch = fakeGithub()) {
      const deps = await makeTestDeps();
      await deps.db.saveSettings(settings);
      TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([]), { provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(HomeComponent);
      fixture.componentInstance.syncFetch = fx;
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      const settled = async () => { for (let i = 0; i < 100 && /…$/.test(root.querySelector('#sync-home-msg')?.textContent?.trim() ?? ''); i++) await flush(); };
      return { deps, root, flush, settled };
    }
    it("un gros bouton « Synchroniser les données » est sur l'accueil, après « Ça ne va pas ce soir »", async () => {
      const { root } = await mount();
      const btn = root.querySelector('#sync-now')!;
      expect(btn.textContent!.trim()).toBe('Synchroniser les données');
      const all = [...root.querySelectorAll('a, button')];
      expect(all[0].id).toBe('help-tonight');
    });
    it("sans jeton : renvoie vers Réglages, sans rien envoyer", async () => {
      const { root, flush } = await mount();
      (root.querySelector('#sync-now') as HTMLElement).click(); await flush();
      expect(root.querySelector('#sync-setup')!.getAttribute('href')).toBe('#/reglages');
    });
    it("demande le mot de passe, synchronise, et le retient si on le souhaite ; le tap suivant est direct", async () => {
      const { deps, root, flush, settled } = await mount({ syncToken: 't' });
      (root.querySelector('#sync-now') as HTMLElement).click(); await flush();
      const input = root.querySelector<HTMLInputElement>('#sync-home-pass')!;
      input.value = 'mot de passe solide'; input.dispatchEvent(new Event('input')); await flush();
      (root.querySelector('#sync-go') as HTMLElement).click(); await flush(); await settled();
      expect(root.querySelector('#sync-home-msg')!.textContent).toContain('Synchronisé');
      expect((await deps.db.getSettings()).syncPass).toBe('mot de passe solide');
      expect(root.querySelector('#sync-ask')).toBeNull();
      (root.querySelector('#sync-now') as HTMLElement).click(); await flush(); await settled();
      expect(root.querySelector('#sync-home-msg')!.textContent).toContain('Synchronisé');
    });
    it("mot de passe retenu devenu faux : il est oublié et on le redemande", async () => {
      const fx = fakeGithub();
      const other = await makeTestDeps();
      await other.db.saveSettings({ syncToken: 't' });
      await pushSync(other, 'mot de passe solide', fx);
      const { deps, root, flush, settled } = await mount({ syncToken: 't', syncPass: 'un autre mot de passe' }, fx);
      (root.querySelector('#sync-now') as HTMLElement).click(); await flush(); await settled();
      expect(root.querySelector('#sync-home-msg')!.textContent).toContain('ne convient pas');
      expect((await deps.db.getSettings()).syncPass).toBeNull();
      expect(root.querySelector('#sync-home-pass')).not.toBeNull();
    });
  });
});
