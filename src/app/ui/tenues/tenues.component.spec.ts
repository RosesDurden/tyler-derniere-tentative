import { TestBed } from '@angular/core/testing';
import { TenuesComponent } from './tenues.component';

describe('TenuesComponent', () => {
  it("propose une tenue selon l'occasion et l'ambiance, avec des liens de recherche sortants", async () => {
    TestBed.configureTestingModule({ imports: [TenuesComponent] });
    const f = TestBed.createComponent(TenuesComponent);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const before = root.querySelector('#outfit-title')!.textContent;
    root.querySelector<HTMLElement>('.occasion-choice[data-id="sortie"]')!.click();
    root.querySelector<HTMLElement>('.ambiance-choice[data-id="soigne"]')!.click();
    await f.whenStable();
    expect(root.querySelector('#outfit-title')!.textContent).not.toBe(before);
    const links = root.querySelectorAll<HTMLAnchorElement>('a.shop-link');
    expect(links.length).toBeGreaterThanOrEqual(6);
    for (const a of Array.from(links)) { expect(a.target).toBe('_blank'); expect(a.rel).toContain('noopener'); }
    expect(root.textContent).not.toMatch(/morpholog|corps|taille/i);
    expect(root.textContent).toMatch(/Aucune mesure/);
  });
});
