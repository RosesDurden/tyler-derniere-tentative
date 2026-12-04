import { TestBed } from '@angular/core/testing';
import { MealsComponent } from './meals.component';
import { DEPS } from '../../core/deps';
import { AiError } from '../../core/ai/client';
import { makeTestDeps, type } from '../../testing/helpers';

async function setup(answer: () => Promise<string>) {
  const deps = await makeTestDeps(answer);
  TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const fixture = TestBed.createComponent(MealsComponent);
  const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
  await flush();
  const root = fixture.nativeElement as HTMLElement;
  const click = async (sel: string) => { root.querySelector<HTMLElement>(sel)!.click(); await flush(); };
  return { deps, root, flush, click };
}

import { failText } from './meals.component';
describe('failText', () => {
  it("crédit épuisé : message clair ; refus inattendu : code et motif ; autres : message habituel", () => {
    expect(failText({ reason: 'bad-response', status: 400, detail: 'Your credit balance is too low to access the API' })).toContain('crédit');
    expect(failText({ reason: 'bad-response', status: 404, detail: 'model: x' })).toContain('(code 404 : model: x)');
    expect(failText({ reason: 'network' })).toContain('connexion');
  });
});

describe('MealsComponent', () => {
  it("pendant l'estimation, un signe discret montre que ça travaille", async () => {
    const { root, flush } = await setup(() => new Promise<string>(() => {}));
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes');
    root.querySelector<HTMLElement>('#estimate')!.click();
    await flush();
    expect(root.querySelector('#estimating')!.getAttribute('role')).toBe('status');
  });

  it("modifier le texte après l'estimation efface la proposition : les chiffres suivent toujours le texte", async () => {
    const { root, click } = await setup(async () => '{"kcalMin":300,"kcalMax":400}');
    const box = root.querySelector<HTMLTextAreaElement>('#meal-text')!;
    type(box, 'pâtes');
    await click('#estimate');
    expect(root.querySelector('#proposal')).not.toBeNull();
    type(box, 'pâtes et un yaourt');
    await new Promise(r => setTimeout(r, 40));
    expect(root.querySelector('#proposal')).toBeNull();
    expect(root.querySelector('#estimate')).not.toBeNull();
  });

  it('accessibilité : champ étiqueté', async () => {
    const { root } = await setup(async () => 'x');
    expect(root.querySelector('#meal-text')!.getAttribute('aria-label')).toBeTruthy();
  });

  it("propose une fourchette ; « Garder » enregistre ; la liste n'affiche que le texte, la fourchette au toucher", async () => {
    const { deps, root, click } = await setup(async () => '{"kcalMin":300,"kcalMax":400}');
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, '2 œufs, du pain, un yaourt');
    await click('#estimate');
    expect(root.querySelector('#proposal')!.textContent).toContain('300');
    await click('#keep');
    expect((await deps.db.listMeals('2026-12-01', '2026-12-01')).length).toBe(1);
    const list = root.querySelector('#meal-list')!;
    expect(list.textContent).toContain('2 œufs, du pain, un yaourt');
    expect(list.textContent).toContain('≈ 300 – 400 kcal'); // total estimé du jour
    expect(root.querySelector('#today-totals [data-key="kcal"]')!.textContent).toContain('300 – 400 kcal');
    await click('.meal-item');
    expect(root.querySelector('#meal-list')!.textContent).toContain('300');
  });

  it('le détail des macros est montré avec la proposition et sur chaque repas noté', async () => {
    const { root, click } = await setup(async () => '{"kcalMin":500,"kcalMax":600,"proteines":25,"glucides":70,"lipides":15}');
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes au fromage');
    await click('#estimate');
    expect(root.querySelector('#proposal-macros')!.textContent).toContain('glucides 70 g · protéines 25 g · lipides 15 g');
    await click('#keep');
    await click('.meal-item');
    expect(root.querySelector('.detail')!.textContent).toContain('glucides 70 g · protéines 25 g · lipides 15 g');
  });

  it('« Supprimer » retire un repas de la liste et de la base, sans rien dire de plus', async () => {
    const { deps, root, click } = await setup(async () => '{"kcalMin":300,"kcalMax":400}');
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes');
    await click('#estimate');
    await click('#keep');
    expect(root.querySelector('.delete-meal')).toBeNull();
    await click('.meal-item');
    expect(root.querySelector('.delete-meal')!.textContent).toContain('Supprimer');
    await click('.delete-meal');
    expect(await deps.db.listMeals('2026-12-01', '2026-12-01')).toEqual([]);
    expect(root.querySelector('.meal-item')).toBeNull();
  });

  it('« Corriger » permet de saisir un nombre', async () => {
    const { deps, root, click } = await setup(async () => '{"kcalMin":300,"kcalMax":400}');
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes');
    await click('#estimate');
    await click('#correct');
    type(root.querySelector<HTMLInputElement>('#manual-kcal')!, '650');
    await click('#save-manual');
    const meals = await deps.db.listMeals('2026-12-01', '2026-12-01');
    expect([meals[0].kcalMin, meals[0].kcalMax]).toEqual([650, 650]);
  });

  it('« Noter sans chiffres » enregistre sans chiffres', async () => {
    const { deps, root, click } = await setup(async () => '{"kcalMin":300,"kcalMax":400}');
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes');
    await click('#estimate');
    await click('#no-numbers');
    const meals = await deps.db.listMeals('2026-12-01', '2026-12-01');
    expect(meals[0].kcalMin).toBeNull();
  });

  it("échec d'estimation : propose saisir un nombre ou noter sans chiffres, sans jugement ni rien d'enregistré", async () => {
    const { deps, root, click } = await setup(async () => { throw new AiError('network'); });
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes');
    await click('#estimate');
    expect(root.querySelector('#enter-number')).not.toBeNull();
    expect(root.querySelector('#no-numbers')).not.toBeNull();
    expect(root.textContent).not.toMatch(/raté|craqu|échec|faute|tu dois|mal/i);
    expect(await deps.db.listMeals('2026-12-01', '2026-12-01')).toEqual([]);
  });

  it.each([
    ['no-key', /Réglages/], ['auth', /Réglages/], ['network', /connexion/], ['rate', /sollicité/], ['server', /ne répond pas/], ['bad-response', /refusé la demande/],
  ])("échec « %s » : une raison calme sous le message, sans reproche", async (kind, expected) => {
    const { root, click } = await setup(async () => { throw new AiError(kind as any); });
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'Un cookie aux pépites de chocolat');
    await click('#estimate');
    const hint = root.querySelector('#fail-hint')!.textContent!;
    expect(hint).toMatch(expected);
    expect(hint).not.toMatch(/raté|craqu|échec|faute|tu dois|mal/i);
  });

  it("réponse illisible de l'IA : même repli, avec une raison calme", async () => {
    const { root, click } = await setup(async () => 'Je ne sais pas.');
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'cookie');
    await click('#estimate');
    expect(root.querySelector('#fail-hint')!.textContent).toMatch(/lue comme un nombre/);
  });

  it('estimation absurde : même chose, aucun chiffre faux enregistré', async () => {
    const { deps, root, click } = await setup(async () => '{"kcalMin":10,"kcalMax":50000}');
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes');
    await click('#estimate');
    expect(root.querySelector('#proposal')).toBeNull();
    expect(root.querySelector('#no-numbers')).not.toBeNull();
    expect(await deps.db.listMeals('2026-12-01', '2026-12-01')).toEqual([]);
  });

  it('un nombre manuel invalide est refusé sans rien enregistrer', async () => {
    const { deps, root, click } = await setup(async () => 'n/a');
    type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes');
    await click('#estimate');
    await click('#enter-number');
    type(root.querySelector<HTMLInputElement>('#manual-kcal')!, '99999');
    await click('#save-manual');
    expect(await deps.db.listMeals('2026-12-01', '2026-12-01')).toEqual([]);
    expect(root.querySelector('#manual-kcal')).not.toBeNull();
  });

  it("noter un repas rapporte de l'XP, avec ou sans chiffres, sans rien afficher ici", async () => {
    const { deps, root, click, flush } = await setup(async () => '{"kcalMin":300,"kcalMax":400}');
    const box = root.querySelector<HTMLTextAreaElement>('#meal-text')!;
    type(box, 'pâtes'); await flush();
    await click('#estimate'); await click('#keep');
    type(box, 'pain'); await flush();
    await click('#estimate'); await click('#no-numbers');
    expect((await deps.db.listXp('2026-12-01', '2026-12-01')).map(e => [e.kind, e.points])).toEqual([['meal', 10], ['meal', 10]]);
    expect(root.textContent).not.toMatch(/XP/);
  });

  describe('code-barres', () => {
    afterEach(() => vi.unstubAllGlobals());
    const product = { status: 1, product: { product_name: 'Skyr citron', brands: 'Siggi', nutriments: { 'energy-kcal_100g': 63 } } };

    it('un numéro tapé trouve le produit ; la quantité donne une proposition à garder', async () => {
      vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => product }));
      const { deps, root, click, flush } = await setup(async () => '');
      await click('#scan-open');
      type(root.querySelector<HTMLInputElement>('#barcode-input')!, '3017620422003'); await flush();
      await click('#barcode-go');
      expect(root.querySelector('#product')!.textContent).toContain('Skyr citron (Siggi)');
      type(root.querySelector<HTMLInputElement>('#grams')!, '150'); await flush();
      await click('#use-product');
      expect(root.querySelector<HTMLTextAreaElement>('#meal-text')!.value).toBe('Skyr citron (Siggi), 150 g');
      expect(root.querySelector('#proposal')!.textContent).toContain('95 – 95');
      await click('#keep');
      expect((await deps.db.listMeals('2026-12-01', '2026-12-01'))[0]).toMatchObject({ kcalMin: 95, kcalMax: 95 });
    });

    it('numéro invalide ou produit inconnu : message calme, on peut continuer avec des mots', async () => {
      vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => ({ status: 0 }) }));
      const { root, click, flush } = await setup(async () => '');
      await click('#scan-open');
      type(root.querySelector<HTMLInputElement>('#barcode-input')!, '123'); await flush();
      await click('#barcode-go');
      expect(root.querySelector('#scan-hint')!.textContent).toMatch(/numéro/);
      type(root.querySelector<HTMLInputElement>('#barcode-input')!, '3017620422003'); await flush();
      await click('#barcode-go');
      expect(root.querySelector('#scan-hint')!.textContent).toMatch(/pas trouvé/);
      await click('#scan-close');
      expect(root.querySelector('#barcode-input')).toBeNull();
    });
  });

  describe('observation', () => {
    const start = async (deps: any) => { await deps.db.saveSettings({ observationStart: '2026-12-01', observationEnd: null }); };

    it("hors observation : ni humeur, ni contexte, ni heure", async () => {
      const { root } = await setup(async () => '');
      expect(root.querySelector('.mood-choice')).toBeNull();
      expect(root.querySelector('#meal-context')).toBeNull();
      expect(root.querySelector('#meal-time')).toBeNull();
    });

    it("pendant l'observation : humeur, contexte et heure facultatifs, enregistrés avec le repas", async () => {
      const deps = await makeTestDeps(async () => '');
      await start(deps);
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      const click = async (sel: string) => { root.querySelector<HTMLElement>(sel)!.click(); await flush(); };
      type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes'); await flush();
      await click('.mood-choice[data-mood="Tension"]');
      expect(root.querySelector('.mood-choice[data-mood="Tension"]')!.getAttribute('aria-pressed')).toBe('true');
      type(root.querySelector<HTMLInputElement>('#meal-context')!, 'après la réunion'); await flush();
      type(root.querySelector<HTMLInputElement>('#meal-time')!, '20:30'); await flush();
      await click('#estimate');
      await click('#no-numbers');
      const m = (await deps.db.listMeals('2026-12-01', '2026-12-01'))[0];
      expect(m).toMatchObject({ text: 'pâtes', mood: 'Tension', context: 'après la réunion' });
      expect(new Date(m.eatenAt!).getHours()).toBe(20);
      expect(new Date(m.eatenAt!).getMinutes()).toBe(30);
    });

    it("heure dans le futur : message calme, rien d'enregistré", async () => {
      const deps = await makeTestDeps(async () => '');
      await start(deps);
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes'); await flush();
      type(root.querySelector<HTMLInputElement>('#meal-time')!, '23:59'); await flush();
      root.querySelector<HTMLElement>('#estimate')!.click(); await flush();
      root.querySelector<HTMLElement>('#no-numbers')!.click(); await flush();
      expect(root.querySelector('#time-hint')!.textContent).toMatch(/heure/);
      expect(await deps.db.listMeals('2026-12-01', '2026-12-01')).toEqual([]);
    });

    it("« Hier » permet de noter un repas de la veille au soir, et le message n'emploie pas « trop »", async () => {
      const deps = await makeTestDeps(async () => '');
      await start(deps);
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes'); await flush();
      type(root.querySelector<HTMLInputElement>('#meal-time')!, '23:30'); await flush();
      root.querySelector<HTMLElement>('#meal-yesterday')!.click(); await flush();
      root.querySelector<HTMLElement>('#estimate')!.click(); await flush();
      root.querySelector<HTMLElement>('#no-numbers')!.click(); await flush();
      expect(root.querySelector('#time-hint')).toBeNull();
      expect((await deps.db.listMeals('2026-11-30', '2026-11-30')).length).toBe(1);
    });
    it("message d'heure impossible : sans « trop », et il propose « Hier »", async () => {
      const deps = await makeTestDeps(async () => '');
      await start(deps);
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      type(root.querySelector<HTMLTextAreaElement>('#meal-text')!, 'pâtes'); await flush();
      type(root.querySelector<HTMLInputElement>('#meal-time')!, '23:59'); await flush();
      root.querySelector<HTMLElement>('#estimate')!.click(); await flush();
      root.querySelector<HTMLElement>('#no-numbers')!.click(); await flush();
      const msg = root.querySelector('#time-hint')!.textContent!;
      expect(msg).not.toMatch(/\btrop\b/i);
      expect(msg).toContain('Hier');
    });

    it("dans le détail d'un repas, humeur et contexte se modifient", async () => {
      const deps = await makeTestDeps(async () => '');
      await start(deps);
      await deps.db.addMeal({ id: 'm1', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'riz', kcalMin: null, kcalMax: null });
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      root.querySelector<HTMLElement>('.meal-item')!.click(); await flush();
      root.querySelector<HTMLElement>('.edit-mood[data-mood="Joie"]')!.click(); await flush();
      type(root.querySelector<HTMLInputElement>('#edit-context')!, 'avec des amis'); await flush();
      root.querySelector<HTMLElement>('#save-edit')!.click(); await flush();
      expect((await deps.db.listMeals('2026-12-01', '2026-12-01'))[0]).toMatchObject({ mood: 'Joie', context: 'avec des amis', text: 'riz' });
    });
  });

  describe('photo', () => {
    async function setupPhoto(answer: string | (() => Promise<string>)) {
      const deps = await makeTestDeps(async () => (typeof answer === 'string' ? answer : answer()));
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      (fixture.componentInstance as any).readPhoto = async () => 'AAAA';
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      const pick = async () => {
        const input = root.querySelector<HTMLInputElement>('#photo-file')!;
        Object.defineProperty(input, 'files', { value: [new File(['x'], 'p.jpg', { type: 'image/jpeg' })], configurable: true });
        input.dispatchEvent(new Event('change')); await flush();
      };
      return { deps, root, flush, pick, click: async (sel: string) => { root.querySelector<HTMLElement>(sel)!.click(); await flush(); } };
    }
    it("propose une liste d'aliments, rien n'est coché d'office ; cocher + corriger remplit le texte", async () => {
      const { root, pick, click, flush } = await setupPhoto('{"aliments":["pâtes","riz","sauce"]}');
      expect(root.querySelector('#photo-open')).not.toBeNull();
      await pick();
      const checks = root.querySelectorAll<HTMLInputElement>('.food-check');
      expect(checks.length).toBe(3);
      expect([...checks].every(c => !c.checked)).toBe(true);
      checks[0].click(); await flush();
      const fix = root.querySelectorAll<HTMLInputElement>('.food-fix')[1];
      fix.value = 'quinoa'; fix.dispatchEvent(new Event('input')); await flush();
      const extra = root.querySelector<HTMLInputElement>('#food-extra')!;
      extra.value = 'pain'; extra.dispatchEvent(new Event('input')); await flush();
      await click('#photo-use');
      expect(root.querySelector<HTMLTextAreaElement>('#meal-text')!.value).toBe('pâtes, quinoa, pain');
      expect(root.querySelector('#estimate')).not.toBeNull();
    });
    it("on choisit le nombre d'exemplaires d'un aliment : « 3 × pâtes »", async () => {
      const { root, pick, click, flush } = await setupPhoto('{"aliments":["pâtes"]}');
      await pick();
      root.querySelector<HTMLInputElement>('.food-check')!.click(); await flush();
      await click('.qty-more'); await click('.qty-more');
      expect(root.querySelector('.food-qty')!.textContent!.trim()).toBe('3');
      await click('.qty-less');
      await click('.qty-more');
      await click('#photo-use');
      expect(root.querySelector<HTMLTextAreaElement>('#meal-text')!.value).toBe('3 × pâtes');
    });
    it("deux entrées : prendre une photo (appareil) ou en choisir une dans la photothèque", async () => {
      const { root, flush } = await setupPhoto('{"aliments":["riz"]}');
      expect(root.querySelector('#photo-file')!.getAttribute('capture')).toBe('environment');
      const lib = root.querySelector<HTMLInputElement>('#photo-library-file')!;
      expect(lib.hasAttribute('capture')).toBe(false);
      expect(root.querySelector('#photo-library')).not.toBeNull();
      Object.defineProperty(lib, 'files', { value: [new File(['x'], 'p.jpg', { type: 'image/jpeg' })], configurable: true });
      lib.dispatchEvent(new Event('change')); await flush();
      expect(root.querySelectorAll('.food-check').length).toBe(1);
    });
    it("échec du service : message calme, on peut écrire à la main", async () => {
      const { root, pick } = await setupPhoto('bof');
      await pick();
      expect(root.querySelector('#photo-fail')).not.toBeNull();
      expect(root.querySelector('#meal-text')).not.toBeNull();
      expect(root.querySelector('#photo-fail')!.textContent).not.toMatch(/\btrop\b/i);
    });
    it("la photo n'est pas enregistrée : rien dans la base ni la sauvegarde", async () => {
      const { deps, pick } = await setupPhoto('{"aliments":["pâtes"]}');
      await pick();
      expect(JSON.stringify(await deps.db.exportAll())).not.toContain('AAAA');
    });
  });

  describe('estimer après coup', () => {
    async function setupLate(ask: (r: any) => Promise<string>) {
      const deps = await makeTestDeps(ask);
      await deps.db.addMeal({ id: 'old', dayKey: '2026-11-29', createdAt: '2026-11-29T12:00:00.000Z', text: '3 tortillas', kcalMin: null, kcalMax: null });
      await deps.db.addMeal({ id: 'done', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'riz', kcalMin: 300, kcalMax: 400 });
      await deps.db.addMeal({ id: 'ancient', dayKey: '2026-11-10', createdAt: '2026-11-10T12:00:00.000Z', text: 'très vieux', kcalMin: null, kcalMax: null });
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      return { deps, root, flush, click: async (sel: string) => { root.querySelector<HTMLElement>(sel)!.click(); await flush(); } };
    }
    it("liste les repas des 7 derniers jours sans chiffres, et eux seuls", async () => {
      const { root } = await setupLate(async () => '{"kcalMin":400,"kcalMax":600}');
      const items = [...root.querySelectorAll('#to-estimate .pending-item')].map(e => e.textContent);
      expect(items.length).toBe(1);
      expect(items[0]).toContain('3 tortillas');
    });
    it("relancer l'estimation enregistre la fourchette et retire le repas de la liste", async () => {
      const { deps, root, click } = await setupLate(async () => '{"kcalMin":400,"kcalMax":600}');
      await click('.re-estimate');
      expect((await deps.db.listMeals('2026-11-29', '2026-11-29'))[0]).toMatchObject({ kcalMin: 400, kcalMax: 600 });
      expect(root.querySelector('#to-estimate')).toBeNull();
    });
    it("échec : message calme, saisie manuelle possible, le repas reste noté", async () => {
      const { deps, root, flush, click } = await setupLate(async () => 'bof');
      await click('.re-estimate');
      expect(root.querySelector('.re-fail')).not.toBeNull();
      expect((await deps.db.listMeals('2026-11-29', '2026-11-29'))[0].kcalMin).toBeNull();
      const input = root.querySelector<HTMLInputElement>('#re-manual')!;
      input.value = '550'; input.dispatchEvent(new Event('input')); await flush();
      await click('#re-manual-save');
      expect((await deps.db.listMeals('2026-11-29', '2026-11-29'))[0]).toMatchObject({ kcalMin: 550, kcalMax: 550 });
    });
    it("un repas d'aujourd'hui déjà chiffré peut être réestimé depuis son détail", async () => {
      const deps = await makeTestDeps(async () => '{"kcalMin":500,"kcalMax":700}');
      await deps.db.addMeal({ id: 't', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'pâtes', kcalMin: 100, kcalMax: 200 });
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      root.querySelector<HTMLElement>('.meal-item')!.click(); await flush();
      root.querySelector<HTMLElement>('.re-estimate-again')!.click(); await flush();
      expect((await deps.db.listMeals('2026-12-01', '2026-12-01'))[0]).toMatchObject({ kcalMin: 500, kcalMax: 700 });
    });
  });

  describe('répartition par jour', () => {
    async function setupDays() {
      const deps = await makeTestDeps(async () => '');
      await deps.db.addMeal({ id: 'a', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'riz du jour', kcalMin: null, kcalMax: null });
      await deps.db.addMeal({ id: 'b', dayKey: '2026-11-29', createdAt: '2026-11-29T20:00:00.000Z', text: 'pâtes du dimanche', kcalMin: 400, kcalMax: 500 });
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      const flush = async () => { await fixture.whenStable(); await new Promise(r => setTimeout(r, 40)); await fixture.whenStable(); };
      await flush();
      const root = fixture.nativeElement as HTMLElement;
      const dayText = (k: string) => root.querySelector(`.day[data-day="${k}"]`)!.textContent!;
      return { deps, fixture, root, flush, dayText, click: async (sel: string) => { root.querySelector<HTMLElement>(sel)!.click(); await flush(); } };
    }
    it("affiche 7 jours, chacun avec ses repas, aujourd'hui d'abord", async () => {
      const { root, dayText } = await setupDays();
      const heads = [...root.querySelectorAll('.day h2')].map(h => h.childNodes[0].textContent!.trim());
      expect(heads.length).toBe(7);
      expect(heads.slice(0, 3)).toEqual(["Aujourd'hui", 'Hier', 'dimanche 29 novembre']);
      expect(dayText('2026-12-01')).toContain('riz du jour');
      expect(dayText('2026-11-29')).toContain('pâtes du dimanche');
      expect(dayText('2026-11-30')).toContain('Rien de noté');
    });
    it("ajouter un oubli sur un jour passé : sans heure, sans chiffres, il apparaît dans « À estimer »", async () => {
      const { deps, root, flush, click, dayText } = await setupDays();
      await click('.add-forgot[data-day="2026-11-30"]');
      const input = root.querySelector<HTMLInputElement>('#forgot-text')!;
      input.value = 'un yaourt'; input.dispatchEvent(new Event('input')); await flush();
      await click('#forgot-save');
      const [m] = await deps.db.listMeals('2026-11-30', '2026-11-30');
      expect(m).toMatchObject({ text: 'un yaourt', late: true, kcalMin: null });
      expect(dayText('2026-11-30')).toContain('un yaourt');
      expect(root.querySelector('#to-estimate')!.textContent).toContain('un yaourt');
    });
    it("aujourd'hui n'a pas de bouton « oubli » (le formulaire du haut sert)", async () => {
      const { root } = await setupDays();
      expect(root.querySelector('.add-forgot[data-day="2026-12-01"]')).toBeNull();
    });
    it("« Déplacer vers… » envoie le repas sur un autre jour", async () => {
      const { deps, root, flush } = await setupDays();
      root.querySelector<HTMLElement>('.day[data-day="2026-12-01"] .meal-item')!.click(); await flush();
      const sel = root.querySelector<HTMLSelectElement>('#move-day')!;
      expect([...sel.options].some(o => o.value === '2026-12-01')).toBe(false);
      sel.value = '2026-11-30'; sel.dispatchEvent(new Event('change')); await flush();
      expect((await deps.db.listMeals('2026-11-30', '2026-11-30'))[0]).toMatchObject({ id: 'a', late: true });
      expect(await deps.db.listMeals('2026-12-01', '2026-12-01')).toEqual([]);
    });
    it("le glisser-déposer entre deux jours déplace le repas ; déposer dans le même jour ne fait rien", async () => {
      const { deps, fixture, flush } = await setupDays();
      const meal = (await deps.db.listMeals('2026-11-29', '2026-11-29'))[0];
      const zone = (k: string) => ({ data: k });
      const same = zone('2026-11-29');
      await fixture.componentInstance.onDrop({ previousContainer: same, container: same, item: { data: meal } } as any);
      expect((await deps.db.listMeals('2026-11-29', '2026-11-29')).length).toBe(1);
      await fixture.componentInstance.onDrop({ previousContainer: zone('2026-11-29'), container: zone('2026-11-27'), item: { data: meal } } as any);
      await flush();
      expect((await deps.db.listMeals('2026-11-27', '2026-11-27'))[0]).toMatchObject({ id: 'b', late: true });
    });
  });

  describe("photo prise depuis l'accueil", () => {
    it("l'écran Repas analyse la photo remise et propose la liste", async () => {
      const { handOffPhoto } = await import('../../core/meals/handoff');
      const deps = await makeTestDeps(async () => '{"aliments":["riz","poulet"]}');
      TestBed.configureTestingModule({ imports: [MealsComponent], providers: [{ provide: DEPS, useValue: deps }] });
      const fixture = TestBed.createComponent(MealsComponent);
      (fixture.componentInstance as any).readPhoto = async () => 'AAAA';
      handOffPhoto(new File(['x'], 'p.jpg', { type: 'image/jpeg' }));
      await fixture.whenStable(); await new Promise(r => setTimeout(r, 80)); await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).querySelectorAll('.food-check').length).toBe(2);
    });
  });
});
