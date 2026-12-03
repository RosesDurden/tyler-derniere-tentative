import { CategoryId, Recipe, RECIPES, recipesFor } from './recipes';

const CATS: readonly CategoryId[] = ['petit-dejeuner', 'collation', 'avant-sport', 'dejeuner', 'diner', 'dessert'];
export const isFavoriteId = (v: unknown): v is string =>
  typeof v === 'string' && /^(g:(petit-dejeuner|collation|avant-sport|dejeuner|diner|dessert):\d{1,9}|[a-z0-9-]{1,40})$/.test(v);

type Tag = 'protéines' | 'glucides' | 'lipides' | 'fibres' | 'calcium' | 'fer' | 'vitamines' | 'plaisir';
interface Item { n: string; t: Tag[] }
const I = (n: string, ...t: Tag[]): Item => ({ n, t });

const FRUITS = [I('banane', 'glucides', 'fibres'), I('pomme', 'glucides', 'fibres'), I('poire', 'glucides', 'fibres'), I('fruits rouges', 'vitamines', 'glucides'), I('mangue', 'vitamines', 'glucides'),
  I('clémentines', 'vitamines', 'glucides'), I('kiwi', 'vitamines'), I('pêche', 'vitamines', 'glucides'), I('raisin', 'glucides'), I('ananas', 'vitamines', 'glucides')];
const LAITIERS = [I('skyr', 'protéines', 'calcium'), I('yaourt grec', 'protéines', 'calcium'), I('fromage blanc', 'protéines', 'calcium'), I('yaourt nature', 'protéines', 'calcium')];
const CROQUANTS = [I('granola', 'glucides'), I('noix', 'lipides'), I('amandes', 'lipides', 'fibres'), I('noisettes', 'lipides'), I('graines de courge', 'lipides', 'fer'), I('noix de coco râpée', 'lipides'), I('flocons d\'avoine', 'glucides', 'fibres')];
const DOUCEURS = [I('miel', 'glucides'), I('sirop d\'érable', 'glucides'), I('confiture', 'glucides'), I('chocolat noir râpé', 'plaisir', 'fer')];
const EPICES = ['cannelle', 'vanille', 'cardamome'];
const TARTINADES = [I('beurre de cacahuète', 'lipides', 'protéines'), I('purée d\'amande', 'lipides', 'protéines'), I('fromage frais', 'calcium', 'lipides'), I('houmous', 'protéines', 'fibres'), I('avocat écrasé', 'lipides', 'fibres')];
const SUCRES_TARTINE = [TARTINADES[0], TARTINADES[1]];
const PAINS = [I('pain complet', 'glucides', 'fibres'), I('pain de campagne', 'glucides'), I('pain aux céréales', 'glucides', 'fibres')];
const CEREALES = [I('riz', 'glucides'), I('quinoa', 'glucides', 'protéines'), I('boulgour', 'glucides', 'fibres'), I('semoule', 'glucides'), I('pâtes', 'glucides'), I('orge perlé', 'glucides', 'fibres'), I('patate douce', 'glucides', 'fibres')];
const LEGUMINEUSES = [I('pois chiches', 'protéines', 'fibres', 'fer'), I('lentilles vertes', 'protéines', 'fer', 'fibres'), I('haricots rouges', 'protéines', 'fibres'), I('haricots blancs', 'protéines', 'fibres'),
  I('edamame', 'protéines', 'fibres'), I('tofu', 'protéines', 'calcium'), I('falafels', 'protéines', 'fibres'), I('tempeh', 'protéines', 'fibres')];
const LEGUMES = ['courgette', 'aubergine', 'poivron', 'brocoli', 'carotte', 'courge butternut', 'champignons', 'épinards', 'chou-fleur', 'tomates'].map(n => I(n, 'vitamines', 'fibres'));
const CRUDITES = ['concombre', 'tomates cerises', 'carottes râpées', 'roquette', 'radis'].map(n => I(n, 'vitamines'));
const SAUCES = [I('sauce tahini-citron', 'lipides'), I('sauce yaourt-menthe', 'calcium'), I('pesto', 'lipides'), I('sauce tomate', 'vitamines'), I('sauce soja-gingembre'), I('vinaigrette à la moutarde', 'lipides')];
const FROMAGES = [I('feta', 'calcium', 'protéines'), I('mozzarella', 'calcium', 'protéines'), I('parmesan', 'calcium', 'protéines'), I('chèvre', 'calcium', 'protéines'), I('comté râpé', 'calcium', 'protéines')];
const OEUFS = I('œufs', 'protéines');
const FRUITS_SECS = [I('abricots secs', 'glucides', 'fer'), I('raisins secs', 'glucides'), I('dattes', 'glucides', 'fibres'), I('figues sèches', 'glucides', 'fibres')];
const LAIT = I('lait ou boisson végétale', 'calcium');
const CHOCO = I('chocolat noir', 'plaisir', 'fer');

/** Ordre de grandeur par ingrédient (mesures de cuisine, pour une personne). */
const QTY: Record<string, string> = {
  'banane': '1', 'pomme': '1', 'poire': '1', 'fruits rouges': '1 poignée', 'mangue': '½', 'clémentines': '2', 'kiwi': '2', 'pêche': '1', 'raisin': '1 petite grappe', 'ananas': '3 tranches',
  'skyr': '1 pot', 'yaourt grec': '1 pot', 'fromage blanc': '1 pot', 'yaourt nature': '1 pot',
  'granola': '2 cuillères à soupe', 'noix': '1 petite poignée', 'amandes': '1 petite poignée', 'noisettes': '1 petite poignée', 'graines de courge': '1 cuillère à soupe', 'noix de coco râpée': '1 cuillère à soupe', "flocons d'avoine": '3 cuillères à soupe',
  'miel': '1 cuillère à café', "sirop d'érable": '1 cuillère à café', 'confiture': '1 cuillère à café', 'chocolat noir râpé': '1 cuillère à café', 'chocolat noir': '2 carrés',
  'beurre de cacahuète': '1 cuillère à soupe', "purée d'amande": '1 cuillère à soupe', 'fromage frais': '2 cuillères à soupe', 'houmous': '3 cuillères à soupe', 'avocat écrasé': '½ avocat', 'avocat': '½',
  'pain complet': '2 tranches', 'pain de campagne': '2 tranches', 'pain aux céréales': '2 tranches', 'pain': '1 tranche',
  'riz': '2 poignées (cru)', 'quinoa': '3 cuillères à soupe (cru)', 'boulgour': '3 cuillères à soupe (cru)', 'semoule': '3 cuillères à soupe (cru)', 'pâtes': '1 grosse poignée (crues)', 'orge perlé': '3 cuillères à soupe (cru)', 'patate douce': '1 moyenne',
  'pois chiches': '½ boîte', 'lentilles vertes': '4 cuillères à soupe (cuites)', 'haricots rouges': '4 cuillères à soupe', 'haricots blancs': '4 cuillères à soupe', 'edamame': '1 poignée', 'tofu': '½ bloc', 'falafels': '4 ou 5', 'tempeh': '½ paquet',
  'courgette': '1', 'aubergine': '½', 'poivron': '1', 'brocoli': '1 poignée de fleurettes', 'carotte': '2', 'courge butternut': '2 grosses tranches', 'champignons': '1 poignée', 'épinards': '2 poignées', 'chou-fleur': '1 poignée de fleurettes', 'tomates': '2',
  'concombre': '½', 'tomates cerises': '1 poignée', 'carottes râpées': '1 poignée', 'roquette': '1 poignée', 'radis': '1 poignée',
  'sauce tahini-citron': '1 cuillère à soupe', 'sauce yaourt-menthe': '2 cuillères à soupe', 'pesto': '1 cuillère à soupe', 'sauce tomate': '3 cuillères à soupe', 'sauce soja-gingembre': '1 cuillère à soupe', 'vinaigrette à la moutarde': '1 cuillère à soupe',
  'feta': '1 poignée', 'mozzarella': '½ boule', 'parmesan': '1 cuillère à soupe', 'chèvre': '3 tranches', 'comté râpé': '1 poignée',
  'œufs': '2', 'abricots secs': '1 petite poignée', 'raisins secs': '1 petite poignée', 'dattes': '3', 'figues sèches': '3', 'lait ou boisson végétale': '1 verre',
  "galettes de riz": '2', 'galettes de blé': '2', 'galettes de maïs': '2', 'lait de coco': '½ boîte', 'crème': '3 cuillères à soupe', "huile d'olive": '1 cuillère à soupe',
};
const withQty = (n: string) => (QTY[n] ? `${n} : ${QTY[n]}` : n);

function rng(seed: number, category: string) {
  let h = 0; for (const c of category) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  let a = (seed * 2654435761 + h) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ORDER: Tag[] = ['protéines', 'glucides', 'lipides', 'fibres', 'calcium', 'fer', 'vitamines', 'plaisir'];
function containsOf(items: Item[]): string {
  const parts: string[] = [];
  for (const tag of ORDER) {
    const names = [...new Set(items.filter(i => i.t.includes(tag)).map(i => i.n))].slice(0, 2);
    if (names.length) parts.push(`${tag} (${names.join(', ')})`);
  }
  return cap(parts.join(', ')) + '.';
}

type Gen = (p: <T>(a: readonly T[]) => T) => { title: string; items: Item[]; steps: string[]; minutes: number };

const TEMPLATES: Record<CategoryId, Gen[]> = {
  'petit-dejeuner': [
    p => { const l = p(LAITIERS), f = p(FRUITS), c = p(CROQUANTS), d = p(DOUCEURS); return { title: `Bol de ${l.n}, ${f.n} et ${c.n}`, items: [l, f, c, d], minutes: 4, steps: [`Mets le ${l.n} dans un bol.`, `Ajoute ${f.n} en morceaux, puis ${c.n}.`, `Termine avec un peu de ${d.n}.`] }; },
    p => { const t = p(TARTINADES), f = p(FRUITS), b = p(PAINS); return { title: `Tartine ${t.n} et ${f.n}`, items: [b, t, f], minutes: 5, steps: ['Grille le pain.', `Tartine-le de ${t.n}.`, `Ajoute ${f.n} en tranches.`] }; },
    p => { const f = p(FRUITS), e = p(EPICES), d = p(DOUCEURS); return { title: `Porridge ${f.n} et ${e}`, items: [I('flocons d\'avoine', 'glucides', 'fibres'), LAIT, f, d], minutes: 8, steps: ['Chauffe les flocons avec le lait 5 minutes en remuant.', `Ajoute ${f.n} et de la ${e}.`, `Un peu de ${d.n} pour finir.`] }; },
    p => { const v = p(LEGUMES), b = p(PAINS), s = p(['brouillés', 'au plat', 'durs']); return { title: `Œufs ${s} sur du ${b.n}, avec ${v.n}`, items: [OEUFS, b, v], minutes: 10, steps: [`Fais cuire les œufs (${s}).`, 'Grille le pain.', `Fais revenir ${v.n} à la poêle et dresse le tout sur le pain.`] }; },
  ],
  'collation': [
    p => { const f = p(FRUITS), t = p(SUCRES_TARTINE); return { title: `${cap(f.n)} et ${t.n}`, items: [f, t], minutes: 2, steps: [`Coupe ${f.n}.`, `Trempe dans le ${t.n}.`] }; },
    p => { const l = p(LAITIERS), c = p(CROQUANTS), d = p(DOUCEURS); return { title: `${cap(l.n)}, ${c.n} et ${d.n}`, items: [l, c, d], minutes: 2, steps: [`Mets le ${l.n} dans un bol.`, `Ajoute ${c.n} et ${d.n}.`] }; },
    p => { const v = p(CRUDITES), t = p([TARTINADES[3], SAUCES[1], TARTINADES[2]]); return { title: `Bâtonnets de ${v.n} et ${t.n}`, items: [v, t], minutes: 5, steps: [`Coupe ${v.n} en bâtonnets.`, `Trempe-les dans ${t.n}.`] }; },
    p => { const c = p(CROQUANTS), s = p(FRUITS_SECS); return { title: `Mélange de ${c.n}, ${s.n} et chocolat noir`, items: [c, s, CHOCO], minutes: 1, steps: ['Mélange le tout dans un petit bol.', 'Un ou deux carrés de chocolat en plus, si tu veux.'] }; },
  ],
  'avant-sport': [
    p => { const f = p(FRUITS), d = p([DOUCEURS[0], DOUCEURS[2]]), b = p(PAINS); return { title: `${cap(f.n)} et tartine de ${d.n} (${b.n})`, items: [f, b, d], minutes: 3, steps: [`Tartine le pain de ${d.n}.`, `Mange avec ${f.n}, 45 à 90 minutes avant de bouger.`] }; },
    p => { const d = p(DOUCEURS.slice(0, 3)), f = p(FRUITS); return { title: `Yaourt, flocons d'avoine, ${f.n} et ${d.n}`, items: [LAITIERS[3], I('flocons d\'avoine', 'glucides'), f, d], minutes: 3, steps: ['Mélange le yaourt et les flocons.', `Ajoute ${f.n} et ${d.n}.`] }; },
    p => { const f = p(FRUITS), g = p(FRUITS); return { title: `Smoothie ${f.n} et ${g.n}, lait`, items: [f, g, LAIT, I('flocons d\'avoine', 'glucides')], minutes: 5, steps: ['Mets tout dans un blender.', 'Mixe 30 secondes et bois tranquillement.'] }; },
    p => { const f = p(FRUITS), d = p(DOUCEURS.slice(0, 3)); return { title: `Galettes de riz, ${d.n} et ${f.n}`, items: [I('galettes de riz', 'glucides'), d, f], minutes: 3, steps: [`Étale ${d.n} sur les galettes.`, `Ajoute ${f.n} en rondelles.`] }; },
    p => { const s = p(FRUITS_SECS), l = p(LAITIERS); return { title: `${cap(s.n)} et ${l.n}`, items: [s, l], minutes: 2, steps: [`Mets le ${l.n} dans un bol.`, `Ajoute ${s.n}, en morceaux.`] }; },
    p => { const f = p(FRUITS), e = p(EPICES); return { title: `Flocons d'avoine trempés au lait, ${f.n} et ${e}`, items: [I('flocons d\'avoine', 'glucides', 'fibres'), LAIT, f], minutes: 5, steps: ['Mélange les flocons et le lait la veille, ou 10 minutes avant.', `Ajoute ${f.n} et de la ${e}.`] }; },
  ],
  'dejeuner': [
    p => bowl(p, 30),
    p => { const s = p([SAUCES[2], SAUCES[3]]), v = p(LEGUMES), f = p(FROMAGES); return { title: `Pâtes ${s.n}, ${v.n} et ${f.n}`, items: [CEREALES[4], s, v, f], minutes: 20, steps: ['Cuis les pâtes.', `Fais revenir ${v.n}.`, `Mélange avec ${s.n} et ajoute ${f.n}.`] }; },
    p => wrap(p),
    p => { const v = p(LEGUMES), f = p(FROMAGES); return { title: `Omelette ${v.n} et ${f.n}`, items: [OEUFS, v, f], minutes: 12, steps: [`Fais revenir ${v.n} 5 minutes.`, `Verse les œufs battus, ajoute ${f.n} et plie l'omelette.`, 'Sers avec une salade assaisonnée.'] }; },
    p => soupe(p),
  ],
  'diner': [
    p => { const l = p(LEGUMINEUSES), v = p(LEGUMES), c = p([CEREALES[0], CEREALES[2], CEREALES[3]]); return { title: `Curry de ${l.n} et ${v.n}, ${c.n}`, items: [l, v, c, I('lait de coco', 'lipides')], minutes: 30, steps: ['Fais revenir un oignon avec du curry.', `Ajoute ${l.n}, ${v.n}, le lait de coco et un peu d'eau, cuis 15 minutes.`, `Sers sur ${c.n}.`] }; },
    p => { const v = p(LEGUMES), c = p([CEREALES[4], CEREALES[3], CEREALES[0]]), f = p(FROMAGES); return { title: `Gratin de ${v.n} et ${c.n}`, items: [v, c, f, I('crème', 'lipides')], minutes: 40, steps: [`Cuis ${c.n} et ${v.n}.`, 'Mélange avec un peu de crème dans un plat.', `Parsème de ${f.n} et gratine 15 minutes à 200 °C.`] }; },
    p => bowl(p, 30),
    p => soupe(p),
    p => { const l = p(LEGUMINEUSES.slice(0, 5)), c = p(CRUDITES); return { title: `Tacos ${l.n}, ${c.n} et avocat`, items: [I('galettes de maïs', 'glucides'), l, c, I('avocat', 'lipides', 'fibres'), FROMAGES[4]], minutes: 20, steps: [`Réchauffe ${l.n} avec un peu de cumin.`, 'Garnis les galettes.', `Ajoute ${c.n}, l'avocat et du fromage.`] }; },
  ],
  'dessert': [
    p => { const f = p(FRUITS.slice(0, 3)), e = p(EPICES), l = p(LAITIERS), c = p(CROQUANTS.slice(1, 4)); return { title: `${cap(f.n)} rôti(e) à la ${e}, ${l.n} et ${c.n}`, items: [f, l, c], minutes: 25, steps: [`Coupe ${f.n} et mets-le au four avec de la ${e}, 20 minutes à 180 °C.`, `Sers avec ${l.n}.`, `Parsème de ${c.n}.`] }; },
    p => { const d = p(DOUCEURS), c = p(CROQUANTS.slice(1, 4)); return { title: `Bananes poêlées, ${d.n} et ${c.n}`, items: [FRUITS[0], d, c], minutes: 8, steps: ['Coupe les bananes en rondelles et fais-les dorer à la poêle.', `Ajoute ${d.n}.`, `Parsème de ${c.n}.`] }; },
    p => { const f = p(FRUITS), d = p(DOUCEURS); return { title: `Yaourt grec, ${f.n} et ${d.n}`, items: [LAITIERS[1], f, d], minutes: 3, steps: ['Mets le yaourt dans une coupe.', `Ajoute ${f.n} et ${d.n}.`] }; },
    p => { const f = p(FRUITS), c = p(CROQUANTS.slice(1, 4)); return { title: `Chocolat noir, ${f.n} et ${c.n}`, items: [CHOCO, f, c], minutes: 3, steps: ['Dispose les carrés de chocolat dans une assiette.', `Ajoute ${f.n} et ${c.n}.`] }; },
    p => { const e = p(EPICES), f = p(FRUITS.slice(0, 4)); return { title: `Riz au lait ${e} et ${f.n}`, items: [CEREALES[0], LAIT, f, DOUCEURS[0]], minutes: 35, steps: ['Fais cuire le riz dans le lait à feu doux, 25 minutes.', `Parfume avec de la ${e} et sucre avec un peu de miel.`, `Sers avec ${f.n}.`] }; },
  ],
};

function bowl(p: <T>(a: readonly T[]) => T, minutes: number) {
  const c = p(CEREALES), l = p(LEGUMINEUSES), v = p(LEGUMES), s = p(SAUCES);
  return { title: `Bowl ${c.n}, ${l.n} et ${v.n} rôti(e)`, items: [c, l, v, s, I('huile d\'olive', 'lipides')], minutes,
    steps: [`Fais rôtir ${v.n} au four avec de l'huile d'olive, 20 minutes à 200 °C.`, `Cuis ${c.n} selon le paquet.`, `Assemble avec ${l.n} et ${s.n}.`] };
}
function wrap(p: <T>(a: readonly T[]) => T) {
  const l = p(LEGUMINEUSES), c = p(CRUDITES), s = p(SAUCES.slice(1, 6));
  return { title: `Wrap ${l.n}, ${c.n} et ${s.n}`, items: [I('galettes de blé', 'glucides'), l, c, s], minutes: 15, steps: [`Réchauffe ${l.n}.`, 'Garnis les galettes.', `Ajoute ${c.n} et ${s.n}, puis roule-les.`] };
}
function soupe(p: <T>(a: readonly T[]) => T) {
  const v = p(LEGUMES), l = p(LEGUMINEUSES.slice(0, 5)), b = p(PAINS);
  return { title: `Soupe de ${v.n} et ${l.n}, ${b.n}`, items: [v, l, b], minutes: 30, steps: [`Fais revenir ${v.n} et un oignon.`, `Ajoute ${l.n} et de l'eau, cuis 20 minutes, puis mixe à ton goût.`, `Sers avec ${b.n} grillé.`] };
}

export function generateRecipe(category: CategoryId, seed: number): Recipe {
  const r = rng(seed, category);
  const p = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  const g = p(TEMPLATES[category])(p);
  return {
    id: `g:${category}:${seed}`, category, title: cap(g.title).replace('(e)', 'e'), minutes: g.minutes,
    ingredients: g.items.map(i => withQty(i.n)), serves: 1, steps: g.steps.map(s => s.replace('(e)', '')), contains: containsOf(g.items),
  };
}

/** Une recette par son id : écrite à la main (« porridge ») ou générée (« g:diner:42 »). */
export function findRecipe(id: string): Recipe | null {
  const hand = RECIPES.find(r => r.id === id);
  if (hand) return hand;
  const m = /^g:([a-z-]+):(\d{1,9})$/.exec(id);
  if (!m || !CATS.includes(m[1] as CategoryId)) return null;
  return generateRecipe(m[1] as CategoryId, Number(m[2]));
}

/** Une autre recette au hasard dans la même catégorie : surtout inventée, parfois écrite à la main. */
export function randomRecipe(category: CategoryId, excludeId: string | null, rand: () => number = Math.random): Recipe {
  for (let i = 0; i < 20; i++) {
    const hand = recipesFor(category);
    const r = rand() < 0.25 && hand.length > 1 ? hand[Math.floor(rand() * hand.length)] : generateRecipe(category, Math.floor(rand() * 1_000_000));
    if (r.id !== excludeId) return r;
  }
  return generateRecipe(category, 999_999);
}
