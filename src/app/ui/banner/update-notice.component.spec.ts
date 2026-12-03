import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { SwUpdate } from '@angular/service-worker';
import { UpdateNoticeComponent } from './update-notice.component';

function render(sw: any) {
  TestBed.configureTestingModule({ imports: [UpdateNoticeComponent], providers: sw ? [{ provide: SwUpdate, useValue: sw }] : [] });
  const f = TestBed.createComponent(UpdateNoticeComponent);
  return f;
}

describe('UpdateNoticeComponent', () => {
  it("n'affiche rien tant qu'il n'y a pas de mise à jour, puis propose de recharger sans urgence", async () => {
    const versions = new Subject<any>();
    const reload = vi.fn();
    const f = render({ isEnabled: true, versionUpdates: versions.asObservable() });
    f.componentInstance.reload = reload;
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    expect(root.textContent!.trim()).toBe('');
    versions.next({ type: 'VERSION_READY' });
    await f.whenStable();
    expect(root.textContent).toContain('mise à jour');
    expect(root.textContent).not.toMatch(/erreur|urgent|obligatoire/i);
    root.querySelector<HTMLButtonElement>('button')!.click();
    expect(reload).toHaveBeenCalled();
  });

  it("ignore les autres événements et fonctionne sans service worker", async () => {
    const versions = new Subject<any>();
    const f = render({ isEnabled: true, versionUpdates: versions.asObservable() });
    await f.whenStable();
    versions.next({ type: 'VERSION_DETECTED' });
    await f.whenStable();
    expect((f.nativeElement as HTMLElement).textContent!.trim()).toBe('');
    TestBed.resetTestingModule();
    const g = render(null);
    await g.whenStable();
    expect((g.nativeElement as HTMLElement).textContent!.trim()).toBe('');
  });
});
