import { renderStartupFallback } from './startup-fallback';
import { STATIC_OPENING } from './core/coach/guardrails';

describe('renderStartupFallback', () => {
  it("affiche l'accueil doux et le 3114 quand la base ne s'ouvre pas, jamais un écran vide", () => {
    const host = document.createElement('div');
    renderStartupFallback(host);
    expect(host.textContent).toContain(STATIC_OPENING);
    expect(host.querySelector('a[href="tel:3114"]')).not.toBeNull();
    expect(host.textContent).not.toMatch(/erreur|échec|raté/i);
  });
});
