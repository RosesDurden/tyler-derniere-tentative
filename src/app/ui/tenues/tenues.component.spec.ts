import { TestBed } from '@angular/core/testing';
import { TenuesComponent } from './tenues.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';

async function setup(imageKey?: string) {
  const deps = await makeTestDeps();
  if (imageKey) await deps.db.saveSettings({ imageKey } as any);
  TestBed.configureTestingModule({ imports: [TenuesComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const f = TestBed.createComponent(TenuesComponent);
  const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
  await flush();
  const root = f.nativeElement as HTMLElement;
  return { root, flush, click: async (s: string) => { root.querySelector<HTMLElement>(s)!.click(); await flush(); } };
}
afterEach(() => vi.unstubAllGlobals());

describe('TenuesComponent', () => {
  it("propose une tenue selon l'occasion et l'ambiance, avec des liens de recherche sortants", async () => {
    const { root, click } = await setup();
    const before = root.querySelector('#outfit-title')!.textContent;
    await click('.occasion-choice[data-id="sortie"]');
    await click('.ambiance-choice[data-id="soigne"]');
    expect(root.querySelector('#outfit-title')!.textContent).not.toBe(before);
    const links = root.querySelectorAll<HTMLAnchorElement>('a.shop-link');
    expect(links.length).toBeGreaterThanOrEqual(6);
    for (const a of Array.from(links)) { expect(a.target).toBe('_blank'); expect(a.rel).toContain('noopener'); }
    expect(root.textContent).not.toMatch(/morpholog|corps|taille/i);
    expect(root.textContent).toMatch(/Aucune mesure/);
  });

  it('dessin à plat gratuit : une forme par pièce, sans personne, avec un nom accessible', async () => {
    const { root, click } = await setup();
    const n = () => root.querySelectorAll('#outfit-flat .flat-piece').length;
    expect(n()).toBeGreaterThanOrEqual(3);
    expect(root.querySelector('#outfit-flat')!.getAttribute('role')).toBe('img');
    expect(root.querySelector('#outfit-flat')!.getAttribute('aria-label')).toMatch(/Tenue/);
    await click('.occasion-choice[data-id="travail"]');
    await click('.ambiance-choice[data-id="soigne"]');
    expect(n()).toBe(5);
  });

  it('copier la demande pour ChatGPT ou Gemini : texte seulement, sans photo, gratuit', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const { root, click } = await setup();
    await click('.mode-choice[data-mode="porte"]');
    await click('#copy-prompt');
    expect(writeText).toHaveBeenCalledTimes(1);
    const text = (writeText.mock.calls[0] as any)[0] as string;
    expect(text).toMatch(/visage non visible/);
    expect(text).toContain('Uniqlo');
    expect(root.querySelector('#copy-hint')!.textContent).toMatch(/Copié/);
    const hrefs = Array.from(root.querySelectorAll<HTMLAnchorElement>('a.assistant-link')).map(a => a.href);
    expect(hrefs).toEqual(['https://chatgpt.com/', 'https://gemini.google.com/app']);
  });

  it('propose des sites de mode pour hommes, ouverts hors de l\'appli', async () => {
    const { root } = await setup();
    const links = root.querySelectorAll<HTMLAnchorElement>('#sites a.site-link');
    expect(links.length).toBeGreaterThanOrEqual(6);
    for (const a of Array.from(links)) { expect(a.target).toBe('_blank'); expect(a.rel).toContain('noopener'); expect(a.href).toMatch(/^https:/); }
  });

  it("sans clé d'images : un renvoi calme vers Réglages, aucun appel", async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f);
    const { root, click } = await setup();
    await click('#gen-image');
    expect(root.querySelector('#image-hint')!.textContent).toMatch(/Réglages/);
    expect(f).not.toHaveBeenCalled();
  });

  it("avec une clé : génère l'image de la tenue, à plat par défaut, et peut la fermer", async () => {
    const f = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ data: [{ b64_json: 'QUJD' }] }) }));
    vi.stubGlobal('fetch', f);
    const { root, click } = await setup('sk-img');
    await click('#gen-image');
    expect(root.querySelector<HTMLImageElement>('#outfit-image')!.src).toBe('data:image/png;base64,QUJD');
    expect(root.querySelector<HTMLImageElement>('#outfit-image')!.alt).toMatch(/Tenue/);
    expect(JSON.parse((f.mock.calls[0] as any)[1].body).prompt).toMatch(/aucune personne/);
    await click('#image-close');
    expect(root.querySelector('#outfit-image')).toBeNull();
  });

  it('429 : on parle de quota ou de crédit, sans accuser le service', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 429, json: async () => ({}) }));
    const { root, click } = await setup('k');
    await click('#gen-image');
    expect(root.querySelector('#image-hint')!.textContent).toMatch(/crédit/);
  });

  it('un échec reste calme', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 401, json: async () => ({}) }));
    const { root, click } = await setup('sk-img');
    await click('#gen-image');
    expect(root.querySelector('#image-hint')!.textContent).toMatch(/clé/);
    expect(root.querySelector('#outfit-image')).toBeNull();
  });
});
