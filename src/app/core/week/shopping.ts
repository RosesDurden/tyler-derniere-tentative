import { Ing, phrase } from '../cooking';
import { Recipe } from '../recipes';

export interface ShopItem { key: string; text: string }
export interface ShopGroup { aisle: string; items: ShopItem[] }

const AISLES: { name: string; re: RegExp }[] = [
  { name: 'À vérifier chez toi', re: /^(sel|huile|poivre|cannelle|vanille|cardamome|curry|cumin|paprika|herbes|epice|vinaigre|moutarde)/ },
  { name: 'Fruits et légumes', re: /^(banane|pomme|poire|fruits-rouges|mangue|clementine|kiwi|peche|raisin$|ananas|citron|orange|courgette|aubergine|poivron|brocoli|carotte|courge|champignon|epinard|chou|tomate|concombre|roquette|radis|oignon|ail|avocat|salade|persil|coriandre|menthe|gingembre|patate|legume|laitue|mais$)/ },
  { name: 'Frais et produits laitiers', re: /^(skyr|yaourt|fromage|feta|mozzarella|parmesan|chevre|comte|creme|lait$|beurre|tofu|tempeh|houmous|falafel|mousse)/ },
  { name: 'Épicerie', re: /./ },
];
const SKIP = /^(eau)/;
const aisleOf = (id: string) => AISLES.find(a => a.re.test(id))!.name;
export const AISLE_ORDER = ['Fruits et légumes', 'Frais et produits laitiers', 'Épicerie', 'À vérifier chez toi'];

/** Additionne les ingrédients de plusieurs recettes (quantités par portion) pour N portions de chacune, rangés par rayon. */
export function shoppingList(recipes: Recipe[], portions: number): ShopGroup[] {
  const sum = new Map<string, Ing>();
  for (const r of recipes) for (const i of r.items) {
    if (SKIP.test(i.id)) continue;
    const k = `${i.name}|${i.unit}`, cur = sum.get(k);
    sum.set(k, cur ? { ...cur, per: cur.per + i.per } : { ...i });
  }
  const groups = new Map<string, ShopItem[]>();
  for (const [key, i] of sum) {
    const aisle = aisleOf(i.id);
    const text = aisle === 'À vérifier chez toi' ? i.name : phrase(i, portions);
    (groups.get(aisle) ?? groups.set(aisle, []).get(aisle)!).push({ key, text });
  }
  return AISLE_ORDER.filter(a => groups.has(a)).map(aisle => ({ aisle, items: groups.get(aisle)!.sort((x, y) => x.text.localeCompare(y.text, 'fr')) }));
}

/** Texte à copier / partager. */
export const shoppingText = (groups: ShopGroup[], checked: Set<string>) =>
  groups.map(g => `${g.aisle}\n` + g.items.filter(i => !checked.has(i.key)).map(i => `- ${i.text}`).join('\n')).filter(t => t.includes('\n- ')).join('\n\n');
