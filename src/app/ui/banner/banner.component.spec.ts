import { TestBed } from '@angular/core/testing';
import { InstallBannerComponent } from './banner.component';

async function render(standalone: boolean) {
  TestBed.configureTestingModule({ imports: [InstallBannerComponent] });
  const f = TestBed.createComponent(InstallBannerComponent);
  f.componentRef.setInput('standalone', standalone);
  await f.whenStable();
  return f.nativeElement as HTMLElement;
}

describe('InstallBannerComponent', () => {
  it("le bandeau explique Safari et l'installation", async () => {
    const root = await render(false);
    expect(root.textContent).toContain('Tu es dans Safari');
    expect(root.textContent).toContain("Sur l'écran d'accueil");
  });
  it('le bandeau disparaît une fois installée', async () => {
    expect((await render(true)).textContent!.trim()).toBe('');
  });
});
