/** Quantités de cuisine : stockées par portion, affichées pour N portions, avec des unités qu'on sait mesurer chez soi. */
export type Unit = 'g' | 'ml' | 'pièce' | 'c. à soupe' | 'c. à café' | 'gousse' | 'poignée' | 'tranche' | 'pincée' | 'filet' | 'au goût';
export interface Ing { id: string; name: string; per: number; unit: Unit; pl?: string }

export const DEFAULT_PORTIONS = 4; // 2 personnes × 2 repas
export const MIN_PORTIONS = 1;
export const MAX_PORTIONS = 8;

export const ing = (id: string, name: string, per: number, unit: Unit, pl?: string): Ing => ({ id, name, per, unit, ...(pl ? { pl } : {}) });

const halves = (v: number) => Math.max(0.5, Math.round(v * 2) / 2);
const frac = (v: number) => {
  const w = Math.floor(v), h = v - w >= 0.5;
  return w === 0 ? '½' : h ? `${w} ½` : String(w);
};
const five = (v: number) => Math.max(5, Math.round(v / 5) * 5);
const de = (n: string) => (/^[aeiouyhàâéèêîôûœ]/i.test(n) ? `d'${n}` : `de ${n}`);
const num = (v: number) => String(v).replace('.', ',');
const WORD: Partial<Record<Unit, [string, string]>> = {
  'gousse': ['gousse', 'gousses'], 'poignée': ['poignée', 'poignées'], 'tranche': ['tranche', 'tranches'], 'pincée': ['pincée', 'pincées'],
};

/** « 240 g », « 400 ml », « 2 », « 1 ½ c. à soupe » : la quantité seule, sans le nom. */
export function amount(i: Ing, portions: number): string {
  const v = i.per * portions;
  switch (i.unit) {
    case 'g': { const g = five(v); return g >= 1000 ? `${num(Math.round(g / 100) / 10)} kg` : `${g} g`; }
    case 'ml': { const m = five(v); return m >= 1000 ? `${num(Math.round(m / 100) / 10)} L` : `${m} ml`; }
    case 'au goût': return 'au goût';
    case 'filet': return 'un filet';
    case 'pièce': return frac(halves(v));
    default: {
      const q = halves(v), w = WORD[i.unit];
      return `${frac(q)} ${w ? (q >= 2 ? w[1] : w[0]) : i.unit}`;
    }
  }
}

/** La phrase complète : « 240 g de lentilles corail », « 2 oignons », « 1 ½ c. à soupe d'huile d'olive », « sel au goût ». */
export function phrase(i: Ing, portions: number): string {
  if (i.unit === 'au goût') return `${i.name} au goût`;
  if (i.unit === 'filet') return `un filet ${de(i.name)}`;
  const a = amount(i, portions);
  if (i.unit === 'pièce') return `${a} ${halves(i.per * portions) >= 2 ? (i.pl ?? i.name + 's') : i.name}`;
  return `${a} ${de(i.name)}`;
}

/** Remplace {id} par la phrase de l'ingrédient pour N portions. */
export function renderStep(step: string, items: Ing[], portions: number): string {
  return step.replace(/\{([a-z0-9-]+)\}/g, (_, id: string) => {
    const it = items.find(x => x.id === id);
    return it ? phrase(it, portions).replace(/ \([^)]*\)/g, "") : `{${id}}`;
  });
}
export const renderSteps = (steps: string[], items: Ing[], portions: number) => steps.map(s => renderStep(s, items, portions));
export const renderIngredients = (items: Ing[], portions: number) => items.map(i => phrase(i, portions));

/** Cuisson des féculents « à la casserole d'eau » : simple et pardonnée quand on débute. Minutes indicatives, le paquet fait foi. */
export const CEREAL_MINUTES: Record<string, number> = { riz: 12, quinoa: 12, boulgour: 10, 'orge-perle': 25, pates: 10 };

/** Légumes rôtis au four à 200 °C : découpe et durée. */
export const ROAST: Record<string, { cut: string; minutes: number }> = {
  courgette: { cut: 'en demi-rondelles de 1 cm', minutes: 20 },
  aubergine: { cut: 'en dés de 2 cm', minutes: 25 },
  poivron: { cut: 'en lanières de 2 cm de large', minutes: 20 },
  brocoli: { cut: 'en petits bouquets', minutes: 20 },
  carotte: { cut: 'en rondelles de 5 mm', minutes: 25 },
  'courge-butternut': { cut: 'en cubes de 2 cm', minutes: 25 },
  champignons: { cut: 'en quartiers', minutes: 15 },
  epinards: { cut: '', minutes: 0 },
  'chou-fleur': { cut: 'en petits bouquets', minutes: 25 },
  tomates: { cut: 'en quartiers', minutes: 20 },
};
