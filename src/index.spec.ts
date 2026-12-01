import { readFileSync } from 'node:fs';

describe('index.html', () => {
  const html = readFileSync('src/index.html', 'utf8');
  it("n'autorise que l'API d'IA comme requête externe", () => {
    expect(html).toContain("connect-src 'self' https://api.anthropic.com");
    expect(html).toContain('lang="fr"');
  });
  it('est prête pour iPhone', () => {
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('apple-mobile-web-app-capable');
    expect(html).toContain('apple-touch-icon');
  });
});
