import { TestBed } from '@angular/core/testing';
import { ObservationComponent } from './observation.component';
import { DEPS } from '../../core/deps';
import { dayKey } from '../../core/dates';
import { makeTestDeps } from '../../testing/helpers';

async function setup(settings: any = {}) {
  const deps = await makeTestDeps();
  await deps.db.saveSettings({ apiKey: 'sk-secret', imageKey: 'sk-img', ...settings });
  TestBed.configureTestingModule({ imports: [ObservationComponent], providers: [{ provide: DEPS, useValue: deps }] });
  const f = TestBed.createComponent(ObservationComponent);
  const flush = async () => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
  await flush();
  const root = f.nativeElement as HTMLElement;
  return { deps, root, flush, click: async (s: string) => { root.querySelector<HTMLElement>(s)!.click(); await flush(); } };
}
const today = (deps: any) => deps.now();

describe('ObservationComponent', () => {
  it('sans période : un bouton pour commencer', async () => {
    const { root, click } = await setup();
    expect(root.querySelector('#obs-start')).not.toBeNull();
    expect(root.querySelector('#obs-stop')).toBeNull();
    await click('#obs-start');
    expect(root.textContent).toContain('Jour 1 sur 14');
  });
  it('en cours : jour affiché sans barre ni série, arrêt et bilan', async () => {
    const { deps, root, click } = await setup();
    const d = today(deps);
    const k = new Date(d.getTime() - 4 * 86400000);
    await deps.db.saveSettings({ observationStart: `${k.getFullYear()}-${String(k.getMonth() + 1).padStart(2, '0')}-${String(k.getDate()).padStart(2, '0')}` });
    await click('#obs-start').catch(() => {});
    const f2 = TestBed.createComponent(ObservationComponent);
    await f2.whenStable(); await new Promise(r => setTimeout(r, 40)); await f2.whenStable();
    const r2 = f2.nativeElement as HTMLElement;
    expect(r2.querySelector('progress, [role="progressbar"]')).toBeNull();
    expect(r2.textContent).not.toMatch(/série|record/i);
    expect(r2.querySelector('#obs-stop')).not.toBeNull();
    expect(r2.querySelector('#obs-report')).not.toBeNull();
    void root;
  });
  it("arrêter termine la période ; le bilan reste affichable, et on peut relancer", async () => {
    const { root, click } = await setup();
    await click('#obs-start');
    await click('#obs-stop');
    await click('#obs-confirm');
    expect(root.querySelector('#obs-restart')).not.toBeNull();
    await click('#obs-report');
    expect(root.querySelector('#report')!.textContent).toContain('Rien de noté sur cette période');
  });
  it("la révocation du fichier d'export est différée (iOS)", async () => {
    const { deps, click } = await setup();
    await click('#obs-start');
    let revoked = 0;
    (URL as any).createObjectURL = () => 'blob:x';
    (URL as any).revokeObjectURL = () => { revoked++; };
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {};
    await click('#obs-report');
    await click('#obs-export');
    HTMLAnchorElement.prototype.click = orig;
    expect(revoked).toBe(0);
    void deps;
  });
  it("arrêter et recommencer demandent une confirmation", async () => {
    const { root, click } = await setup();
    await click('#obs-start');
    await click('#obs-stop');
    expect(root.querySelector('#obs-restart')).toBeNull();
    expect(root.querySelector('#obs-stop')).not.toBeNull();
    await click('#obs-confirm');
    expect(root.querySelector('#obs-restart')).not.toBeNull();
    await click('#obs-restart');
    expect(root.querySelector('#obs-restart')).not.toBeNull();
    await click('#obs-confirm');
    expect(root.textContent).toContain('Jour 1 sur 14');
  });
  it("le bilan contient les sections attendues et l'export est un fichier .md sans clés", async () => {
    const { deps, root, click } = await setup();
    await click('#obs-start');
    await deps.db.addMeal({ id: 'm1', text: 'Salade', kcalMin: 300, kcalMax: 400, dayKey: dayKey(deps.now()), createdAt: deps.now().toISOString() } as any);
    await click('#obs-report');
    const text = root.querySelector('#report')!.textContent!;
    expect(text).toContain('Entraînements');
    let blob: Blob | null = null; let name = '';
    spyOn_(URL, 'createObjectURL', (b: Blob) => { blob = b; return 'blob:x'; });
    spyOn_(URL, 'revokeObjectURL', () => {});
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) { name = this.download; };
    await click('#obs-export');
    HTMLAnchorElement.prototype.click = orig;
    expect(name).toMatch(/^observation-\d{4}-\d{2}-\d{2}-\d{4}-\d{2}-\d{2}\.md$/);
    const body = await (blob as unknown as Blob).text();
    expect(body).not.toContain('sk-secret');
    expect(body).not.toContain('sk-img');
  });
});

function spyOn_(o: any, k: string, fn: any) { o[k] = fn; }
