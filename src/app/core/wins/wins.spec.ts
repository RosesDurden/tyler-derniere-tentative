import { makeTestDeps } from '../../testing/helpers';
import { Win } from '../types';
import { parseWinText, saveWin, pickRemembered } from './wins';

const w = (id: string): Win => ({ id, dayKey: '2026-11-20', createdAt: '2026-11-20T20:00:00.000Z', text: id });

describe('parseWinText', () => {
  it('nettoie les espaces et accepte une phrase courte', () => expect(parseWinText('  J\'ai marché dehors  ')).toBe("J'ai marché dehors"));
  it.each(['', '   ', 'x'.repeat(281)])('refuse %j', t => expect(parseWinText(t)).toBeNull());
  it('accepte exactement 280 caractères', () => expect(parseWinText('x'.repeat(280))).not.toBeNull());
});

describe('saveWin', () => {
  it('enregistre au jour courant', async () => {
    const deps = await makeTestDeps();
    const saved = await saveWin(deps, 'Une longue marche');
    expect(saved.dayKey).toBe('2026-12-01');
    expect(await deps.db.listRecentWins(5)).toEqual([saved]);
  });
});

describe('pickRemembered', () => {
  it('rien quand le journal est vide', () => expect(pickRemembered([], '2026-12-01', 0)).toBeNull());
  it('stable pour un même jour, sans clignoter', () => {
    const wins = [w('a'), w('b'), w('c')];
    expect(pickRemembered(wins, '2026-12-01', 0)).toEqual(pickRemembered(wins, '2026-12-01', 0));
  });
  it('« Une autre » parcourt toutes les victoires avant de revenir', () => {
    const wins = [w('a'), w('b'), w('c')];
    const seen = [0, 1, 2].map(i => pickRemembered(wins, '2026-12-01', i)!.id);
    expect(new Set(seen).size).toBe(3);
    expect(pickRemembered(wins, '2026-12-01', 3)!.id).toBe(seen[0]);
  });
  it('avec une seule victoire, toujours la même', () => expect(pickRemembered([w('a')], '2026-12-01', 5)!.id).toBe('a'));
});
