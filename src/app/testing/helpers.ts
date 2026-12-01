import 'fake-indexeddb/auto';
import { openAppDb } from '../core/db';
import { Deps } from '../core/deps';
import { Ask } from '../core/ai/client';

let n = 0;
/** Dépendances de test : vraie base en mémoire, IA simulée, horloge fixe. */
export async function makeTestDeps(ask?: Ask, now = new Date(2026, 11, 1, 22, 0)): Promise<Deps & { ask: ReturnType<typeof vi.fn> }> {
  let id = 0;
  let tick = 0;
  return {
    db: await openAppDb('ui-test-' + n++ + '-' + Math.random()),
    ask: (ask as any) ? vi.fn(ask as any) : vi.fn().mockResolvedValue('Je suis là.'),
    now: () => new Date(now.getTime() + 1000 * tick++),
    newId: () => 'id' + id++,
  } as any;
}

export function type(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
