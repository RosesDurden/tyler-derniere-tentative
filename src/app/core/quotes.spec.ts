import { QUOTES, pickQuote } from './quotes';
import { VOICE_IDS } from './types';
import { SENSITIVE } from './coach/guardrails';

const all = VOICE_IDS.flatMap(v => QUOTES[v].map(q => [v, q] as const));

describe('QUOTES', () => {
  it('chaque voix a au moins 8 phrases, toutes différentes', () => {
    for (const v of VOICE_IDS) expect(new Set(QUOTES[v]).size).toBeGreaterThanOrEqual(8);
    expect(new Set(all.map(([, q]) => q)).size).toBe(all.length);
  });
  it('aucun sujet sensible, aucune pression, aucune violence, aucun accord de genre', () => {
    for (const [v, q] of all) {
      expect(q, v + ' : ' + q).not.toMatch(SENSITIVE);
      expect(q, q).not.toMatch(/\d|corps|poids|ventre|physique|muscl|calori|tuer|sang|frapp|combat|douleur|souffr|mourir|faible|honte|nul|dois|il faut|jamais assez|prêt|motivé|fort|seul /i);
      expect(q.length).toBeLessThanOrEqual(140);
    }
  });
});

describe('pickQuote', () => {
  it('stable dans la journée, change avec « une autre », cycle sans erreur', () => {
    expect(pickQuote('batman', '2026-12-03', 0)).toBe(pickQuote('batman', '2026-12-03', 0));
    const seen = new Set(Array.from({ length: QUOTES.batman.length }, (_, i) => pickQuote('batman', '2026-12-03', i)));
    expect(seen.size).toBe(QUOTES.batman.length);
    expect(QUOTES.batman).toContain(pickQuote('batman', '2026-12-03', 999));
  });
});
