import { TestBed } from '@angular/core/testing';
import { FrigoComponent } from './frigo.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';

const idea = { recettes: [{ titre: 'Curry de lentilles', minutes: 35, ingredients: [{ nom: 'lentilles corail', quantite: '240 g' }, { nom: 'oignon', quantite: '2' }], materiel: ['casserole'], etapes: ['Rince.', 'Cuis.'], manque: ['coriandre'] }] };

describe('FrigoComponent', () => {
  beforeEach(() => localStorage.removeItem('compagnon.pantry'));
  async function setup() {
    const deps = await makeTestDeps();
    deps.ask.mockImplementation(async (req: { model: string }) => (req.model.includes('haiku') ? '{"aliments":["lait","œufs"]}' : JSON.stringify(idea)));
    TestBed.configureTestingModule({ imports: [FrigoComponent], providers: [{ provide: DEPS, useValue: deps }] });
    const f = TestBed.createComponent(FrigoComponent);
    f.componentInstance.readPhoto = async () => 'AAA';
    const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
    await flush();
    return { deps, f, root: f.nativeElement as HTMLElement, flush };
  }
  it('photos → liste corrigeable → recettes pour 4 → repas noté', async () => {
    const { deps, f, root, flush } = await setup();
    const input = root.querySelector<HTMLInputElement>('#pantry-library')!;
    Object.defineProperty(input, 'files', { value: [new Blob(['x']), new Blob(['y'])], configurable: true });
    input.dispatchEvent(new Event('change')); await flush();
    expect(root.querySelectorAll('.pantry-items li').length).toBe(2); // fusionnés sans doublon
    root.querySelector<HTMLInputElement>('.pantry-keep')!.click(); await flush();
    expect(f.componentInstance.kept()).toEqual(['œufs']);
    expect(JSON.parse(localStorage.getItem('compagnon.pantry')!)).toEqual(['œufs']);
    const add = root.querySelector<HTMLInputElement>('#pantry-add')!; add.value = 'riz, lentilles';
    root.querySelector<HTMLElement>('#pantry-add-btn')!.click(); await flush();
    expect(f.componentInstance.kept()).toEqual(['œufs', 'riz', 'lentilles']);
    root.querySelector<HTMLElement>('#pantry-suggest')!.click(); await flush();
    expect(root.querySelector('.idea h3')!.textContent).toContain('Curry de lentilles');
    expect(root.querySelector('.missing')!.textContent).toContain('coriandre');
    root.querySelector<HTMLElement>('.log-idea')!.click(); await flush();
    expect((await deps.db.listMeals('0000-01-01', '9999-12-31')).length).toBe(1);
  });
  it('échec de lecture : message, pas de crash', async () => {
    const { f, root, flush } = await setup();
    f.componentInstance.addText('riz'); await flush();
    (TestBed.inject(DEPS) as unknown as { ask: ReturnType<typeof vi.fn> }).ask.mockImplementation(async () => 'bla');
    root.querySelector<HTMLElement>('#pantry-suggest')!.click(); await flush();
    expect(root.querySelector('#pantry-hint')!.textContent).toContain('réessaie');
  });
});

describe('FrigoComponent : envie précise', () => {
  it('une demande libre affiche une recette ; une demande vide invite à écrire', async () => {
    const deps = await makeTestDeps();
    deps.ask.mockImplementation(async () => JSON.stringify({ recettes: [{ titre: 'Smoothie ananas cacahuète', portions: 2, minutes: 5, ingredients: [{ nom: 'ananas', quantite: '300 g' }, { nom: 'beurre de cacahuète', quantite: '2 c. à soupe' }], materiel: ['blender'], etapes: ['Coupe.', 'Mixe.'], manque: [] }] }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [FrigoComponent], providers: [{ provide: DEPS, useValue: deps }] });
    const f = TestBed.createComponent(FrigoComponent);
    const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
    await flush();
    const root = f.nativeElement as HTMLElement;
    root.querySelector<HTMLElement>('#wish-go')!.click(); await flush();
    expect(root.querySelector('#pantry-hint')!.textContent).toContain('smoothie');
    root.querySelector<HTMLTextAreaElement>('#wish')!.value = 'un smoothie avec ananas, beurre de cacahuète';
    root.querySelector<HTMLElement>('#wish-go')!.click(); await flush();
    expect(root.querySelector('.idea h3')!.textContent).toContain('Smoothie ananas cacahuète');
    expect(root.querySelector('.idea .note')!.textContent).toContain('2 portions');
  });
});
