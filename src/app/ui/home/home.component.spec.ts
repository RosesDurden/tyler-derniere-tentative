import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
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
    expect(tiles.length).toBe(12);
    for (const t of tiles) {
      expect(t.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
      expect(t.textContent!.trim().length).toBeGreaterThan(2);
    }
    expect(root.querySelector('#need-help-now')!.getAttribute('href')).toBe('tel:3114');
    expect(root.querySelector('.hero-sub')!.textContent).toContain('Je suis là');
  });

  it("ne montre aucun chiffre sur l'accueil en dehors du bloc XP (que la personne peut masquer)", async () => {
    const deps = await makeTestDeps();
    await deps.db.saveSettings({ showXp: false });
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([]), { provide: DEPS, useValue: deps }] });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable();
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

  describe("aujourd'hui", () => {
    async function mount(prep?: (d: any) => Promise<void>) {
      const deps = await makeTestDeps();
      if (prep) await prep(deps);
      TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([]), { provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(HomeComponent);
      await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable();
      return { deps, fixture, root: fixture.nativeElement as HTMLElement };
    }
    it("sans rien : message neutre, pas de séance, pas d'observation ; « Ça ne va pas ce soir » reste le premier lien", async () => {
      const { root } = await mount();
      expect(root.querySelector('#today-meals')!.textContent).toContain('Rien noté');
      expect(root.querySelector('#today-sets')).toBeNull();
      expect(root.querySelector('#today-obs')).toBeNull();
      expect(root.querySelector('a, button')!.id).toBe('help-tonight');
      expect(root.querySelector('#today')!.textContent).not.toMatch(/kcal|objectif|manque|trop/i);
    });
    it("montre les repas et séries du jour et le jour d'observation, avec le total estimé du jour", async () => {
      const { root } = await mount(async d => {
        await d.db.addMeal({ id: 'a', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'riz', kcalMin: 400, kcalMax: 500 });
        await d.db.addMeal({ id: 'b', dayKey: '2026-12-01', createdAt: '2026-12-01T13:00:00.000Z', text: 'pomme', kcalMin: null, kcalMax: null });
        await d.db.addSet({ id: 's', dayKey: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', exercise: 'Squat', reps: 5, weightKg: null });
        await d.db.saveSettings({ observationStart: '2026-12-01' });
      });
      expect(root.querySelector('#today-meals')!.textContent).toContain('2 repas notés');
      expect(root.querySelector('#today')!.textContent).toContain('riz');
      expect(root.querySelector('#today-sets')!.textContent).toContain('1 série');
      expect(root.querySelector('#today-obs')!.textContent).toContain('jour 1 sur 14');
      expect(root.querySelector('#today .day-totals [data-key="kcal"]')!.textContent).toContain('400 – 500 kcal');
      expect(root.querySelector('#today')!.textContent).toContain('1 repas sans chiffres ne sont pas comptés'.replace('1 repas sans chiffres ne sont','1 repas sans chiffres ne sont'));
    });
    it("le niveau et l'XP sont sur l'accueil, avec ce qui en fait gagner ; l'interrupteur de Réglages les masque", async () => {
      const { root } = await mount(async d => {
        await d.db.addXp({ id: 'x', dayKey: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', kind: 'win', points: 15 });
      });
      expect(root.querySelector('#xp-line')!.textContent).toContain('Niveau 1 · Premier pas · 15 XP');
      const rules = root.querySelector('#xp-rules')!.textContent!;
      for (const t of ['qui va bien', 'Choisir un repas', 'Noter un repas', 'série de muscu']) expect(rules).toContain(t);
      TestBed.resetTestingModule();
      const off = await mount(async d => { await d.db.saveSettings({ showXp: false }); });
      expect(off.root.querySelector('#xp-home')).toBeNull();
    });
    it("un point d'humeur en un tap : enregistré, « Noté à HH:MM », sans commentaire", async () => {
      const { deps, root } = await mount();
      (root.querySelector('.checkin-mood[data-mood="Fatigue"]') as HTMLElement).click();
      await new Promise(r => setTimeout(r, 40));
      expect((await deps.db.listCheckins('2026-12-01', '2026-12-01'))[0]).toMatchObject({ mood: 'Fatigue', dayKey: '2026-12-01' });
      expect(root.querySelector('#checkin-msg')!.textContent).toMatch(/^Noté à \d\d:\d\d\.$/);
    });
    it("un bouton photo remet l'image à l'écran Repas (en mémoire) et y mène", async () => {
      const { root } = await mount();
      const nav = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      expect(root.querySelector('#quick-meal')!.getAttribute('href')).toBe('#/repas');
      const input = root.querySelector<HTMLInputElement>('#home-library')!;
      const file = new File(['x'], 'p.jpg', { type: 'image/jpeg' });
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change'));
      await new Promise(r => setTimeout(r, 40));
      const { takePhoto } = await import('../../core/meals/handoff');
      expect(nav).toHaveBeenCalledWith('/repas');
      expect(takePhoto()).toBe(file);
      expect(takePhoto()).toBeNull();
    });
  });
});
