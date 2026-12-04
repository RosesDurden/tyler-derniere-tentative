/**
 * Indicateur d'attente global : tant qu'une requête réseau est en cours (estimation, photo, synchronisation…),
 * une barre fine s'affiche en haut et le bouton touché devient « occupé » (rond qui tourne, non cliquable)
 * jusqu'à la fin de l'action. Aucun écran n'a à s'en occuper.
 */
export interface BusyOptions { win?: Window & typeof globalThis; startWindowMs?: number; graceMs?: number; maxMs?: number }

export function installBusy(opts: BusyOptions = {}): { pending: () => number; uninstall: () => void } {
  const win = opts.win ?? window, doc = win.document;
  const START_WINDOW = opts.startWindowMs ?? 1500, GRACE = opts.graceMs ?? 300, MAX = opts.maxMs ?? 120_000;
  let pending = 0;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  const busyButtons = new Set<HTMLElement>();

  const bar = doc.createElement('div');
  bar.id = 'busy-bar'; bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Action en cours'); bar.hidden = true;
  doc.body.appendChild(bar);

  const setBusy = (b: HTMLElement, on: boolean) => {
    if (on) { b.setAttribute('data-busy', ''); b.setAttribute('aria-busy', 'true'); busyButtons.add(b); }
    else { b.removeAttribute('data-busy'); b.removeAttribute('aria-busy'); busyButtons.delete(b); }
  };
  const settle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (pending === 0) { bar.hidden = true; for (const b of [...busyButtons]) setBusy(b, false); } }, GRACE);
  };

  const realFetch = win.fetch.bind(win);
  win.fetch = ((...args: Parameters<typeof fetch>) => {
    pending++; clearTimeout(idleTimer); bar.hidden = false;
    return realFetch(...args).finally(() => { pending--; if (pending === 0) settle(); });
  }) as typeof fetch;

  const onClick = (e: Event) => {
    const t = e.target as Element | null;
    const b = t?.closest?.('button, .big-button') as HTMLElement | null;
    if (!b || (b as HTMLButtonElement).disabled || b.hasAttribute('data-busy')) return;
    const started = Date.now();
    const watch = () => {
      if (pending > 0) {
        setBusy(b, true);
        setTimeout(() => setBusy(b, false), MAX); // filet de sécurité
      } else if (Date.now() - started < START_WINDOW) setTimeout(watch, 50);
    };
    setTimeout(watch, 0);
  };
  doc.addEventListener('click', onClick, true);

  return {
    pending: () => pending,
    uninstall: () => { doc.removeEventListener('click', onClick, true); win.fetch = realFetch as typeof fetch; bar.remove(); },
  };
}
