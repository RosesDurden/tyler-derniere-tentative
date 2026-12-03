import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withHashLocation } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { DEPS } from './core/deps';
import { makeTestDeps } from './testing/helpers';

describe('routes', () => {
  it('la route bilan existe', () => expect(routes.some(r => r.path === 'bilan')).toBe(true));
  it('la route bien existe', () => expect(routes.some(r => r.path === 'bien')).toBe(true));
  it('la route muscu existe', () => expect(routes.some(r => r.path === 'muscu')).toBe(true));

  it("une route inconnue affiche l'accueil", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes, withHashLocation()), { provide: DEPS, useValue: await makeTestDeps() }] });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/nimporte');
    expect(TestBed.inject(Router).url).toBe('/');
    expect((harness.routeNativeElement as HTMLElement).querySelector('#help-tonight')).not.toBeNull();
  });
});
