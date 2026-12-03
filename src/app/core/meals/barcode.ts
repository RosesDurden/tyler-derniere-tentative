export interface Product { name: string; kcalPer100g: number }
export type LookupResult = { ok: true; product: Product } | { ok: false; reason: 'invalid' | 'unknown' | 'network' };

/** EAN-8, UPC-12, EAN-13 : chiffres seulement, clé de contrôle valide. */
export function isBarcode(input: string): boolean {
  const c = input.trim();
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(c)) return false;
  const d = c.split('').map(Number);
  const check = d.pop()!;
  const sum = d.reverse().reduce((s, n, i) => s + n * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

export function parseProduct(data: any): Product | null {
  if (!data || data.status !== 1 || !data.product) return null;
  const p = data.product;
  const n = p.nutriments ?? {};
  let kcal = Number(n['energy-kcal_100g']);
  if (!Number.isFinite(kcal) || n['energy-kcal_100g'] == null) {
    const kj = Number(n['energy_100g']);
    kcal = n['energy_100g'] != null && Number.isFinite(kj) ? Math.round(kj / 4.184) : NaN;
  }
  if (!Number.isFinite(kcal) || kcal < 0 || kcal > 1000) return null;
  const base = typeof p.product_name === 'string' && p.product_name.trim() ? p.product_name.trim().slice(0, 80) : 'Produit scanné';
  const brand = typeof p.brands === 'string' ? p.brands.split(',')[0].trim().slice(0, 40) : '';
  return { name: brand ? `${base} (${brand})` : base, kcalPer100g: Math.round(kcal) };
}

export function kcalForGrams(per100g: number, grams: number): number | null {
  if (!Number.isFinite(grams) || grams <= 0 || grams > 5000) return null;
  return Math.round((per100g * grams) / 100);
}

/** Seul le numéro du code part vers Open Food Facts : aucune donnée personnelle, aucun en-tête. */
export async function lookupBarcode(code: string, fetchImpl: typeof fetch = (...a) => fetch(...a)): Promise<LookupResult> {
  const c = code.trim();
  if (!isBarcode(c)) return { ok: false, reason: 'invalid' };
  try {
    const res = await fetchImpl(`https://world.openfoodfacts.org/api/v2/product/${c}.json?fields=product_name,brands,nutriments`);
    if (res.status === 404) return { ok: false, reason: 'unknown' };
    if (!res.ok) return { ok: false, reason: 'network' };
    const product = parseProduct(await res.json());
    return product ? { ok: true, product } : { ok: false, reason: 'unknown' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}
