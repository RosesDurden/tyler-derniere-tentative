export async function requestPersistence(): Promise<boolean> {
  try {
    const persist = (globalThis.navigator as Navigator | undefined)?.storage?.persist;
    if (typeof persist !== 'function') return false;
    return (await navigator.storage.persist()) === true;
  } catch {
    return false;
  }
}

export interface StandaloneEnv {
  matchMedia?: (q: string) => { matches: boolean };
  navigator?: { standalone?: boolean };
}

/** Vrai si l'app tourne depuis l'icône de l'écran d'accueil (et non dans Safari). */
export function isStandalone(env: StandaloneEnv = { matchMedia: globalThis.matchMedia?.bind(globalThis), navigator: globalThis.navigator as { standalone?: boolean } }): boolean {
  try {
    if (env.matchMedia?.('(display-mode: standalone)').matches) return true;
  } catch { /* ignore */ }
  return env.navigator?.standalone === true;
}
