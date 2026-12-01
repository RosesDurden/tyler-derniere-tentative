export async function requestPersistence(): Promise<boolean> {
  try {
    const persist = (globalThis.navigator as Navigator | undefined)?.storage?.persist;
    if (typeof persist !== 'function') return false;
    return (await navigator.storage.persist()) === true;
  } catch {
    return false;
  }
}
