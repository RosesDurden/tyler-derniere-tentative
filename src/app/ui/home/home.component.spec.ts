import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  it('le bouton mène au coach', async () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    const a = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('#help-tonight')!;
    expect(a.textContent?.trim()).toBe('Ça ne va pas ce soir');
    expect(a.getAttribute('href')).toBe('#/coach');
  });

  it('les liens mènent aux écrans, dont Muscu', async () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    const hrefs = [...(fixture.nativeElement as HTMLElement).querySelectorAll('nav a')].map(a => a.getAttribute('href'));
    expect(hrefs).toContain('#/muscu');
    expect(hrefs).toContain('#/bien');
    expect(hrefs).toContain('#/bilan');
  });

  it("chaque tuile du menu a une icône décorative et un libellé ; l'aide immédiate reste un lien d'appel", async () => {
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([])] });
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
    TestBed.configureTestingModule({ imports: [HomeComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toMatch(/\d/);
  });
});
