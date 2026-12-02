import { Deps } from '../deps';
import { dayKey } from '../dates';
import { Win } from '../types';

export const WIN_MAX_CHARS = 280;

export function parseWinText(text: string): string | null {
  const t = text.trim();
  return t && t.length <= WIN_MAX_CHARS ? t : null;
}

export async function saveWin(deps: Deps, text: string): Promise<Win> {
  const now = deps.now();
  const win: Win = { id: deps.newId(), dayKey: dayKey(now), createdAt: now.toISOString(), text };
  await deps.db.addWin(win);
  return win;
}

/** Choix stable pour un jour donné (pas de clignotement) ; `offset` fait défiler pour « Une autre ». */
export function pickRemembered(wins: Win[], today: string, offset: number): Win | null {
  if (wins.length === 0) return null;
  let h = 0;
  for (const c of today) h = (h * 31 + c.charCodeAt(0)) % 100000;
  return wins[(h + offset) % wins.length];
}
