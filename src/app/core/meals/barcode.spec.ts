import { isBarcode, parseProduct, kcalForGrams, lookupBarcode } from './barcode';

describe('isBarcode', () => {
  it('accepte EAN-8, UPC-12, EAN-13 avec clé valide', () => {
    expect(isBarcode('3017620422003')).toBe(true);
    expect(isBarcode(' 3017620422003 ')).toBe(true);
    expect(isBarcode('73513537')).toBe(true);
  });
  it('refuse le reste', () => {
    for (const bad of ['', 'abc', '3017620422004', '12345', '30176204220031']) expect(isBarcode(bad)).toBe(false);
  });
});

describe('parseProduct', () => {
  it('lit le nom (avec marque) et les kcal pour 100 g', () => {
    expect(parseProduct({ status: 1, product: { product_name: 'Skyr citron', brands: 'Siggi, Autre', nutriments: { 'energy-kcal_100g': 63 } } }))
      .toEqual({ name: 'Skyr citron (Siggi)', kcalPer100g: 63 });
  });
  it('retombe sur les kJ si les kcal manquent', () => {
    expect(parseProduct({ status: 1, product: { product_name: 'Pain', nutriments: { energy_100g: 1046 } } }))
      .toEqual({ name: 'Pain', kcalPer100g: 250 });
  });
  it('null si inconnu ou sans énergie', () => {
    expect(parseProduct({ status: 0 })).toBeNull();
    expect(parseProduct({ status: 1, product: { product_name: 'X', nutriments: {} } })).toBeNull();
    expect(parseProduct(null)).toBeNull();
    expect(parseProduct({ status: 1, product: { product_name: 'X', nutriments: { 'energy-kcal_100g': 99999 } } })).toBeNull();
  });
});

describe('kcalForGrams', () => {
  it('proportionnel, arrondi, borné', () => {
    expect(kcalForGrams(63, 150)).toBe(95);
    expect(kcalForGrams(63, 0)).toBeNull();
    expect(kcalForGrams(63, 100000)).toBeNull();
    expect(kcalForGrams(63, NaN)).toBeNull();
  });
});

describe('lookupBarcode', () => {
  const ok = (body: unknown) => (async () => ({ ok: true, status: 200, json: async () => body })) as unknown as typeof fetch;
  it('trouvé', async () => {
    const r = await lookupBarcode('3017620422003', ok({ status: 1, product: { product_name: 'Pâte', nutriments: { 'energy-kcal_100g': 539 } } }));
    expect(r).toEqual({ ok: true, product: { name: 'Pâte', kcalPer100g: 539 } });
  });
  it('inconnu', async () => {
    expect(await lookupBarcode('3017620422003', ok({ status: 0 }))).toEqual({ ok: false, reason: 'unknown' });
  });
  it('code invalide : aucun appel réseau', async () => {
    const f = vi.fn();
    expect(await lookupBarcode('123', f as unknown as typeof fetch)).toEqual({ ok: false, reason: 'invalid' });
    expect(f).not.toHaveBeenCalled();
  });
  it('réseau en panne', async () => {
    const f = (async () => { throw new Error('x'); }) as unknown as typeof fetch;
    expect(await lookupBarcode('3017620422003', f)).toEqual({ ok: false, reason: 'network' });
  });
  it('envoie seulement le numéro de code, rien de personnel', async () => {
    const f = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: 0 }) }));
    await lookupBarcode('3017620422003', f as unknown as typeof fetch);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit | undefined];
    expect(url).toMatch(/^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/3017620422003\.json\?fields=/);
    expect(init?.headers).toBeUndefined();
  });
});
