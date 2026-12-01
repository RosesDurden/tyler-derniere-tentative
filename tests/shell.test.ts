import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderHome } from '../src/ui/home';
import { startRouter } from '../src/router';

describe('shell', () => {
  it('le bouton mène au coach', () => {
    const root = document.createElement('div');
    renderHome(root);
    const a = root.querySelector<HTMLAnchorElement>('#help-tonight')!;
    expect(a.textContent).toBe('Ça ne va pas ce soir');
    expect(a.getAttribute('href')).toBe('#/coach');
  });

  it("n'autorise que l'API d'IA comme requête externe", () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain("connect-src 'self' https://api.anthropic.com");
    expect(html).toContain('lang="fr"');
  });

  it('une route inconnue affiche la route de repli', () => {
    location.hash = '#/nimporte';
    const root = document.createElement('div');
    startRouter(root, { '/': (r) => { r.textContent = 'accueil'; } }, '/');
    expect(root.textContent).toBe('accueil');
  });
});
