import { CategoryId, Recipe, RECIPES, recipesFor, makeRecipe } from './recipes';
import { CEREAL_MINUTES, Ing, ROAST, ing } from './cooking';

const CATS: readonly CategoryId[] = ['petit-dejeuner', 'collation', 'avant-sport', 'dejeuner', 'diner', 'dessert'];
export const isFavoriteId = (v: unknown): v is string =>
  typeof v === 'string' && /^(g:(petit-dejeuner|collation|avant-sport|dejeuner|diner|dessert):\d{1,9}|[a-z0-9-]{1,40})$/.test(v);

type Tag = 'protéines' | 'glucides' | 'lipides' | 'fibres' | 'calcium' | 'fer' | 'vitamines' | 'plaisir';
/** Un aliment : ses quantités par portion et ce qu'il apporte. */
interface Food { ing: Ing; tags: Tag[] }
const F = (id: string, name: string, per: number, unit: Ing['unit'], tags: Tag[] = [], pl?: string): Food => ({ ing: ing(id, name, per, unit, pl), tags });

const FRUITS = [F('banane', 'banane', 1, 'pièce', ['glucides', 'fibres']), F('pomme', 'pomme', 1, 'pièce', ['glucides', 'fibres']), F('poire', 'poire', 1, 'pièce', ['glucides', 'fibres']),
  F('fruits-rouges', 'fruits rouges', 80, 'g', ['vitamines', 'glucides']), F('mangue', 'mangue', 0.5, 'pièce', ['vitamines', 'glucides']), F('clementines', 'clémentine', 2, 'pièce', ['vitamines', 'glucides']),
  F('kiwi', 'kiwi', 2, 'pièce', ['vitamines']), F('peche', 'pêche', 1, 'pièce', ['vitamines', 'glucides']), F('raisin', 'raisin', 80, 'g', ['glucides']), F('ananas', 'ananas', 100, 'g', ['vitamines', 'glucides'])];
const FRUIT_PREP: Record<string, string> = {
  banane: 'Pèle {id} et coupe-les en rondelles.', pomme: 'Lave {id}, retire le cœur et coupe-les en petits dés.', poire: 'Lave {id}, retire le cœur et coupe-les en petits dés.',
  'fruits-rouges': 'Rince {id} à l\'eau froide et égoutte-les (surgelés : laisse-les décongeler 10 minutes).', mangue: 'Pèle {id} et coupe la chair autour du noyau en dés.',
  clementines: 'Pèle {id} et sépare les quartiers.', kiwi: 'Pèle {id} et coupe-les en rondelles.', peche: 'Lave {id}, coupe-les en deux, retire le noyau et coupe en tranches.',
  raisin: 'Rince {id} et détache les grains de la grappe.', ananas: 'Coupe {id} en petits morceaux (frais, ou en boîte bien égoutté).',
};
const prepFruit = (f: Food) => FRUIT_PREP[f.ing.id].replace('{id}', `{${f.ing.id}}`);

const LAITIERS = [F('skyr', 'skyr', 150, 'g', ['protéines', 'calcium']), F('yaourt-grec', 'yaourt grec', 125, 'g', ['protéines', 'calcium']), F('fromage-blanc', 'fromage blanc', 125, 'g', ['protéines', 'calcium']), F('yaourt-nature', 'yaourt nature', 125, 'g', ['protéines', 'calcium'])];
const CROQUANTS = [F('granola', 'granola', 30, 'g', ['glucides']), F('noix', 'noix', 20, 'g', ['lipides']), F('amandes', 'amandes', 20, 'g', ['lipides', 'fibres']), F('noisettes', 'noisettes', 20, 'g', ['lipides']),
  F('graines-courge', 'graines de courge', 10, 'g', ['lipides', 'fer']), F('coco-rapee', 'noix de coco râpée', 10, 'g', ['lipides']), F('flocons', "flocons d'avoine", 40, 'g', ['glucides', 'fibres'])];
const DOUCEURS = [F('miel', 'miel', 1, 'c. à café', ['glucides']), F('erable', "sirop d'érable", 1, 'c. à café', ['glucides']), F('confiture', 'confiture', 1, 'c. à café', ['glucides']), F('choco-rape', 'chocolat noir râpé', 10, 'g', ['plaisir', 'fer'])];
const EPICES = [F('cannelle', 'cannelle', 0.25, 'c. à café'), F('vanille', 'vanille en poudre', 0.25, 'c. à café'), F('cardamome', 'cardamome', 0.25, 'c. à café')];
const TARTINADES = [F('cacahuete', 'beurre de cacahuète', 1, 'c. à soupe', ['lipides', 'protéines']), F('amande-puree', "purée d'amande", 1, 'c. à soupe', ['lipides', 'protéines']), F('fromage-frais', 'fromage frais', 30, 'g', ['calcium', 'lipides']),
  F('houmous', 'houmous', 45, 'g', ['protéines', 'fibres']), F('avocat-ecrase', 'avocat', 0.5, 'pièce', ['lipides', 'fibres'])];
const SUCRES_TARTINE = [TARTINADES[0], TARTINADES[1]];
const PAINS = [F('pain-complet', 'pain complet', 2, 'tranche', ['glucides', 'fibres']), F('pain-campagne', 'pain de campagne', 2, 'tranche', ['glucides']), F('pain-cereales', 'pain aux céréales', 2, 'tranche', ['glucides', 'fibres'])];
const CEREALES = [F('riz', 'riz (cru)', 75, 'g', ['glucides']), F('quinoa', 'quinoa (cru)', 60, 'g', ['glucides', 'protéines']), F('boulgour', 'boulgour (cru)', 70, 'g', ['glucides', 'fibres']), F('semoule', 'semoule (crue)', 70, 'g', ['glucides']),
  F('pates', 'pâtes (crues)', 90, 'g', ['glucides']), F('orge-perle', 'orge perlé (cru)', 70, 'g', ['glucides', 'fibres'])];
const LEGUMINEUSES = [F('pois-chiches', 'pois chiches (boîte, égouttés)', 120, 'g', ['protéines', 'fibres', 'fer']), F('lentilles-vertes', 'lentilles vertes cuites (boîte ou bocal, égouttées)', 100, 'g', ['protéines', 'fer', 'fibres']),
  F('haricots-rouges', 'haricots rouges (boîte, égouttés)', 100, 'g', ['protéines', 'fibres']), F('haricots-blancs', 'haricots blancs (boîte, égouttés)', 100, 'g', ['protéines', 'fibres']),
  F('edamame', 'edamame (surgelés)', 80, 'g', ['protéines', 'fibres']), F('tofu', 'tofu ferme', 100, 'g', ['protéines', 'calcium']), F('falafels', 'falafel', 4, 'pièce', ['protéines', 'fibres']), F('tempeh', 'tempeh', 80, 'g', ['protéines', 'fibres'])];
const LEGUMES = [F('courgette', 'courgette', 0.5, 'pièce', ['vitamines', 'fibres']), F('aubergine', 'aubergine', 0.5, 'pièce', ['vitamines', 'fibres']), F('poivron', 'poivron', 0.5, 'pièce', ['vitamines', 'fibres']),
  F('brocoli', 'brocoli', 100, 'g', ['vitamines', 'fibres']), F('carotte', 'carotte', 1, 'pièce', ['vitamines', 'fibres']), F('courge-butternut', 'courge butternut', 200, 'g', ['vitamines', 'fibres']),
  F('champignons', 'champignons de Paris', 100, 'g', ['vitamines', 'fibres']), F('epinards', 'épinards frais', 80, 'g', ['vitamines', 'fibres', 'fer']), F('chou-fleur', 'chou-fleur', 150, 'g', ['vitamines', 'fibres']), F('tomates', 'tomate', 1, 'pièce', ['vitamines', 'fibres'])];
const CRUDITES = [F('concombre', 'concombre', 0.25, 'pièce', ['vitamines']), F('tomates-cerises', 'tomates cerises', 80, 'g', ['vitamines']), F('carottes-rapees', 'carotte râpée', 1, 'pièce', ['vitamines'], 'carottes râpées'), F('roquette', 'roquette', 1, 'poignée', ['vitamines']), F('radis', 'radis', 5, 'pièce', ['vitamines'], 'radis')];
const SAUCES = [F('tahini', 'sauce tahini-citron (purée de sésame, citron, eau)', 1, 'c. à soupe', ['lipides']), F('yaourt-menthe', 'sauce yaourt-menthe', 2, 'c. à soupe', ['calcium']), F('pesto', 'pesto (pot)', 1, 'c. à soupe', ['lipides']),
  F('sauce-tomate', 'sauce tomate (pot)', 3, 'c. à soupe', ['vitamines']), F('soja', 'sauce soja', 1, 'c. à soupe'), F('vinaigrette', 'vinaigrette (huile, vinaigre, moutarde)', 1, 'c. à soupe', ['lipides'])];
const FROMAGES = [F('feta', 'feta', 40, 'g', ['calcium', 'protéines']), F('mozzarella', 'mozzarella', 60, 'g', ['calcium', 'protéines']), F('parmesan', 'parmesan râpé', 10, 'g', ['calcium', 'protéines']),
  F('chevre', 'fromage de chèvre', 40, 'g', ['calcium', 'protéines']), F('comte', 'comté râpé', 25, 'g', ['calcium', 'protéines'])];
const OEUFS = F('oeufs', 'œuf', 2, 'pièce', ['protéines']);
const FRUITS_SECS = [F('abricots-secs', 'abricots secs', 30, 'g', ['glucides', 'fer']), F('raisins-secs', 'raisins secs', 25, 'g', ['glucides']), F('dattes', 'datte', 3, 'pièce', ['glucides', 'fibres']), F('figues-seches', 'figue sèche', 3, 'pièce', ['glucides', 'fibres'])];
const LAIT = F('lait', 'lait (ou boisson végétale)', 200, 'ml', ['calcium']);
const CHOCO = F('chocolat', 'chocolat noir', 20, 'g', ['plaisir', 'fer']);
const huile = (per = 0.5, unit: Ing['unit'] = 'c. à soupe', id = 'huile') => F(id, "huile d'olive", per, unit);
const sel = F('sel', 'sel et poivre', 0, 'au goût');
const coco = F('coco', 'lait de coco', 100, 'ml', ['lipides']);
const creme = F('creme', 'crème', 40, 'ml', ['lipides']);

function rng(seed: number, category: string) {
  let h = 0; for (const c of category) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  let a = (seed * 2654435761 + h) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ORDER: Tag[] = ['protéines', 'glucides', 'lipides', 'fibres', 'calcium', 'fer', 'vitamines', 'plaisir'];
function containsOf(foods: Food[]): string {
  const parts: string[] = [];
  for (const tag of ORDER) {
    const names = [...new Set(foods.filter(f => f.tags.includes(tag)).map(f => f.ing.name.split(' (')[0]))].slice(0, 2);
    if (names.length) parts.push(`${tag} (${names.join(', ')})`);
  }
  return cap(parts.join(', ')) + '.';
}

type Pick = <T>(a: readonly T[]) => T;
type Gen = { title: string; foods: Food[]; steps: string[]; minutes: number; equipment: string[] };
const other = <T extends Food>(p: Pick, list: readonly T[], not: Food): T => { const l = list.filter(x => x.ing.id !== not.ing.id); return p(l.length ? l : list); };

// --- Gestes de cuisine, pour débutant : découpe, feu, durée, signe que c'est prêt ---

const OVEN = 'Préchauffe le four à 200 °C.';
function roast(v: Food, oil: Food): string {
  const r = ROAST[v.ing.id];
  if (v.ing.id === 'epinards') return `Rince {epinards}. Fais chauffer {${oil.ing.id}} dans une grande poêle sur feu moyen, ajoute les épinards et remue 3 minutes, jusqu'à ce qu'ils soient réduits. Sale un peu.`;
  return `Lave {${v.ing.id}}${v.ing.id === 'carotte' ? ' et épluche-les' : ''}, coupe-les ${r.cut}. Étale sur une plaque couverte de papier cuisson, arrose de {${oil.ing.id}}, sale, poivre et mélange avec les mains. Enfourne ${r.minutes} minutes en remuant à mi-cuisson, jusqu'à ce qu'ils soient dorés sur les bords.`;
}
/** Aliments ajoutés par les gestes (huile de poêle, eau…), remis à zéro à chaque recette. */
let EXTRA: Food[] = [];
function cereal(c: Food, extra: Food[]): string {
  const id = c.ing.id;
  if (id === 'semoule') { EXTRA.push(F('eau-semoule', 'eau bouillante', 70, 'ml')); return 'Verse {semoule} dans un saladier, ajoute {eau-semoule}, couvre avec une assiette et attends 5 minutes. Égrène à la fourchette.'; }
  const rinse = id === 'riz' || id === 'quinoa' ? `Rince {${id}} dans une passoire à l'eau froide. ` : '';
  return `${rinse}Porte une grande casserole d'eau salée à ébullition, verse {${id}} et cuis ${CEREAL_MINUTES[id]} minutes (le paquet fait foi). Goûte : tendre mais pas pâteux. Égoutte.`;
}
function legume(l: Food, extra: Food[]): string {
  const id = l.ing.id;
  if (id === 'tofu') { EXTRA.push(huile(1, 'c. à café', 'huile-poele')); return 'Égoutte {tofu}, presse-le 10 minutes entre deux torchons avec une casserole posée dessus, puis coupe-le en cubes de 2 cm. Fais-les dorer 8 minutes dans une poêle avec {huile-poele}, en les retournant.'; }
  if (id === 'tempeh') { EXTRA.push(huile(1, 'c. à café', 'huile-poele')); return 'Coupe {tempeh} en tranches fines (5 mm) et fais-les dorer 4 minutes par face dans une poêle avec {huile-poele}.'; }
  if (id === 'falafels') return 'Réchauffe {falafels} 8 minutes au four à 200 °C, ou 5 minutes à la poêle en les retournant.';
  if (id === 'edamame') return 'Plonge {edamame} dans de l\'eau bouillante 3 minutes, puis égoutte.';
  return `Ouvre la boîte (ou le bocal) de {${id}}, égoutte dans une passoire et rince à l'eau froide.`;
}
const sautee = (v: Food, oil: Food) => `Lave {${v.ing.id}}, coupe-les en petits morceaux. Fais chauffer {${oil.ing.id}} dans une poêle sur feu moyen et fais-les revenir 6 à 8 minutes en remuant, jusqu'à ce qu'ils soient tendres et dorés.`;

function bowl(p: Pick, minutes: number): Gen {
  const c = p(CEREALES.filter(x => x.ing.id !== 'pates' && x.ing.id !== 'semoule')), l = p(LEGUMINEUSES), v = p(LEGUMES.filter(x => x.ing.id !== 'epinards')), s = p(SAUCES), o = huile(), extra: Food[] = [];
  const steps = [OVEN, roast(v, o), cereal(c, extra), legume(l, extra), `Dans chaque bol, mets {${c.ing.id}}, {${l.ing.id}} et {${v.ing.id}}, puis nappe de {${s.ing.id}}.`];
  if (l.ing.id === 'falafels') steps[3] = legume(l, extra);
  return { title: `Bowl ${c.ing.name.split(' (')[0]}, ${l.ing.name.split(' (')[0]} et ${v.ing.name} rôti`, foods: [c, l, v, s, o, ...extra], steps, minutes, equipment: ['une plaque de four', 'du papier cuisson', 'une casserole', 'une passoire', 'des bols'] };
}
function wrap(p: Pick): Gen {
  const l = p(LEGUMINEUSES.filter(x => x.ing.id !== 'edamame')), c = p(CRUDITES), s = p([SAUCES[1], SAUCES[0], SAUCES[3]]), g = F('galettes', 'galette de blé (tortilla)', 1, 'pièce', ['glucides'], 'galettes de blé (tortillas)'), extra: Food[] = [];
  return { title: `Wrap ${l.ing.name.split(' (')[0]}, ${c.ing.name} et ${s.ing.name.split(' (')[0]}`, foods: [g, l, c, s, ...extra],
    steps: [legume(l, extra), `Lave et coupe {${c.ing.id}} en petits morceaux.`, 'Réchauffe {galettes} 20 secondes par face dans une poêle sèche : elles seront souples à rouler.', `Sur chaque galette, étale un peu de {${s.ing.id}}, ajoute les crudités et {${l.ing.id}}, puis roule serré en repliant le bas.`],
    minutes: 20, equipment: ['une poêle', 'un couteau', 'une planche'] };
}
function soupe(p: Pick): Gen {
  const v = p(LEGUMES.filter(x => !['tomates', 'epinards'].includes(x.ing.id))), l = p([LEGUMINEUSES[1], LEGUMINEUSES[2], LEGUMINEUSES[3], LEGUMINEUSES[0]]), b = p(PAINS), o = huile(0.5, 'c. à soupe', 'huile'), ognon = F('oignon', 'oignon', 0.5, 'pièce'), eau = F('eau', 'eau', 300, 'ml');
  return { title: `Soupe de ${v.ing.name} et ${l.ing.name.split(' (')[0]}, ${b.ing.name}`, foods: [v, l, b, o, ognon, eau],
    steps: ['Épluche {oignon} et coupe-les en petits dés.', 'Fais chauffer {huile} dans une grande casserole sur feu moyen, ajoute l\'oignon et cuis 5 minutes, jusqu\'à ce qu\'il soit translucide.', `Lave {${v.ing.id}} (épluche si besoin) et coupe en cubes de 2 cm. Ajoute dans la casserole avec {eau} et sale. Couvre et cuis 20 minutes à frémissement, jusqu'à ce que la pointe d'un couteau entre sans résistance.`,
      `Ajoute {${l.ing.id}} égouttés et rincés et laisse 3 minutes. Mixe en partie avec un mixeur plongeant pour garder des morceaux, ou entièrement si tu préfères.`, 'Goûte, rectifie le sel et sers avec le pain grillé.'],
    minutes: 35, equipment: ['une grande casserole', 'un mixeur plongeant (ou un blender)', 'un couteau', 'une planche'] };
}

const TEMPLATES: Record<CategoryId, ((p: Pick) => Gen)[]> = {
  'petit-dejeuner': [
    p => { const l = p(LAITIERS), f = p(FRUITS), c = p(CROQUANTS), d = p(DOUCEURS); return { title: `Bol de ${l.ing.name}, ${f.ing.name} et ${c.ing.name}`, foods: [l, f, c, d], minutes: 5, equipment: ['4 bols', 'un couteau'],
      steps: [`Répartis {${l.ing.id}} dans 4 bols.`, prepFruit(f), `Ajoute les fruits, puis {${c.ing.id}} au dernier moment pour qu'ils restent croquants.`, `Termine avec {${d.ing.id}}.`] }; },
    p => { const t = p(TARTINADES), f = p(FRUITS), b = p(PAINS); return { title: `Tartine ${t.ing.name} et ${f.ing.name}`, foods: [b, t, f], minutes: 8, equipment: ['un grille-pain', 'un couteau'],
      steps: [`Mets {${b.ing.id}} à griller 2 minutes.`, prepFruit(f), `Étale {${t.ing.id}} sur les tartines chaudes.`, 'Dispose les fruits dessus.'] }; },
    p => { const f = p(FRUITS), e = p(EPICES), d = p(DOUCEURS), fl = CROQUANTS[6]; return { title: `Porridge ${f.ing.name} et ${e.ing.name}`, foods: [fl, LAIT, f, e, d], minutes: 10, equipment: ['une casserole', 'une cuillère en bois'],
      steps: ['Verse {lait} et {flocons} dans la casserole.', "Chauffe à feu moyen 5 minutes en remuant, jusqu'à ce que ce soit épais et crémeux.", prepFruit(f), `Répartis dans des bols, ajoute les fruits, {${e.ing.id}} et {${d.ing.id}}.`] }; },
    p => { const v = p(LEGUMES.filter(x => ['champignons', 'epinards', 'tomates', 'poivron', 'courgette'].includes(x.ing.id))), b = p(PAINS), s = p(['brouillés', 'au plat', 'durs']), o = huile(0.5, 'c. à café');
      const eggs = s === 'brouillés' ? "Casse {oeufs} dans un bol, sale et bats à la fourchette. Verse dans une poêle à feu doux avec un peu d'huile et remue doucement 2 à 3 minutes : ils doivent rester brillants."
        : s === 'au plat' ? "Casse {oeufs} dans une poêle huilée à feu moyen, sale, couvre et cuis 3 minutes : le blanc doit être pris, le jaune encore souple."
        : "Plonge {oeufs} dans l'eau bouillante 9 minutes, puis passe-les sous l'eau froide et écale-les.";
      return { title: `Œufs ${s} sur du ${b.ing.name}, avec ${v.ing.name}`, foods: [OEUFS, b, v, o, sel], minutes: 15, equipment: ['une poêle', 'une casserole', 'un grille-pain'],
        steps: [sautee(v, o), eggs, 'Grille {' + b.ing.id + '} 2 minutes.', 'Dresse les œufs et les légumes sur le pain, avec du sel et du poivre.'] }; },
  ],
  'collation': [
    p => { const f = p(FRUITS), t = p(SUCRES_TARTINE); return { title: `${cap(f.ing.name)} et ${t.ing.name}`, foods: [f, t], minutes: 5, equipment: ['un couteau', 'un petit bol'], steps: [prepFruit(f), `Mets {${t.ing.id}} dans un petit bol et trempe les fruits dedans.`] }; },
    p => { const l = p(LAITIERS), c = p(CROQUANTS.filter(x => x.ing.id !== 'flocons')), d = p(DOUCEURS); return { title: `${cap(l.ing.name)}, ${c.ing.name} et ${d.ing.name}`, foods: [l, c, d], minutes: 3, equipment: ['4 bols'], steps: [`Répartis {${l.ing.id}} dans 4 bols.`, `Ajoute {${c.ing.id}} (concassés si ce sont des noix) et {${d.ing.id}}.`] }; },
    p => { const v = p(CRUDITES.filter(x => x.ing.id !== 'roquette')), t = p([TARTINADES[3], TARTINADES[2]]); return { title: `Bâtonnets de ${v.ing.name} et ${t.ing.name}`, foods: [v, t], minutes: 8, equipment: ['un couteau', 'une planche', 'un bol'],
      steps: [`Lave {${v.ing.id}} (épluche si besoin) et coupe en bâtonnets de la taille d'un doigt.`, `Mets {${t.ing.id}} dans un bol et trempe-les dedans.`] }; },
    p => { const c = p(CROQUANTS.filter(x => ['noix', 'amandes', 'noisettes', 'graines-courge'].includes(x.ing.id))), s = p(FRUITS_SECS); return { title: `Mélange de ${c.ing.name}, ${s.ing.name} et chocolat noir`, foods: [c, s, CHOCO], minutes: 3, equipment: ['un petit bol'], steps: ['Mets {' + c.ing.id + '} et {' + s.ing.id + '} dans un bol.', 'Casse {chocolat} en petits carrés et ajoute-les.'] }; },
  ],
  'avant-sport': [
    p => { const f = p(FRUITS), d = p([DOUCEURS[0], DOUCEURS[2]]), b = p(PAINS); return { title: `${cap(f.ing.name)} et tartine de ${d.ing.name} (${b.ing.name})`, foods: [f, b, d], minutes: 5, equipment: ['un grille-pain', 'un couteau'],
      steps: [`Grille {${b.ing.id}}.`, `Étale {${d.ing.id}} dessus.`, prepFruit(f), 'Mange 45 à 90 minutes avant de bouger : assez tôt pour digérer, assez tard pour avoir de l\'énergie.'] }; },
    p => { const d = p(DOUCEURS.slice(0, 3)), f = p(FRUITS); return { title: `Yaourt, flocons d'avoine, ${f.ing.name} et ${d.ing.name}`, foods: [LAITIERS[3], F('flocons', "flocons d'avoine", 30, 'g', ['glucides']), f, d], minutes: 5, equipment: ['4 bols'],
      steps: ['Mets {yaourt-nature} dans les bols.', 'Ajoute {flocons} et mélange.', prepFruit(f), `Ajoute les fruits et {${d.ing.id}}.`] }; },
    p => { const f = p(FRUITS), g = other(p, FRUITS, f); return { title: `Smoothie ${f.ing.name} et ${g.ing.name}, lait`, foods: [f, g, LAIT, F('flocons', "flocons d'avoine", 20, 'g', ['glucides'])], minutes: 5, equipment: ['un blender'],
      steps: [`Prépare les fruits : ${[f, g].map(x => FRUIT_PREP[x.ing.id].split('.')[0].replace('{id}', `{${x.ing.id}}`)).join(' ; ')}.`, 'Mets tout dans le blender avec {lait} et {flocons}.', 'Mixe 30 secondes jusqu\'à ce que ce soit lisse.'] }; },
    p => { const f = p(FRUITS), d = p(DOUCEURS.slice(0, 3)); return { title: `Galettes de riz, ${d.ing.name} et ${f.ing.name}`, foods: [F('galettes-riz', 'galette de riz', 2, 'pièce', ['glucides'], 'galettes de riz'), d, f], minutes: 5, equipment: ['un couteau'],
      steps: ['Étale {' + d.ing.id + '} sur {galettes-riz}.', prepFruit(f), 'Pose les fruits dessus.'] }; },
    p => { const s = p(FRUITS_SECS), l = p(LAITIERS); return { title: `${cap(s.ing.name)} et ${l.ing.name}`, foods: [s, l], minutes: 3, equipment: ['4 bols'], steps: [`Mets {${l.ing.id}} dans 4 bols.`, `Coupe {${s.ing.id}} en petits morceaux et ajoute-les.`] }; },
    p => { const f = p(FRUITS), e = p(EPICES); return { title: `Flocons d'avoine trempés au lait, ${f.ing.name} et ${e.ing.name}`, foods: [CROQUANTS[6], LAIT, f, e], minutes: 10, equipment: ['4 bols'],
      steps: ['Mélange {flocons} et {lait} dans des bols, la veille ou 10 minutes avant : les flocons gonflent et s\'attendrissent.', prepFruit(f), `Ajoute les fruits et {${e.ing.id}}.`] }; },
  ],
  'dejeuner': [
    p => bowl(p, 40),
    p => { const s = p([SAUCES[2], SAUCES[3]]), v = p(LEGUMES.filter(x => !['epinards'].includes(x.ing.id))), f = p(FROMAGES), o = huile(); const c = CEREALES[4], extra: Food[] = [];
      return { title: `Pâtes ${s.ing.name.split(' (')[0]}, ${v.ing.name} et ${f.ing.name}`, foods: [c, s, v, f, o, ...extra], minutes: 25, equipment: ['une grande casserole', 'une poêle', 'une passoire'],
        steps: [sautee(v, o), cereal(c, extra), `Remets les pâtes dans la casserole hors du feu, ajoute {${s.ing.id}} et un peu d'eau de cuisson pour que ça nappe. Ajoute les légumes et {${f.ing.id}}, mélange et sers.`] }; },
    p => wrap(p),
    p => { const v = p(LEGUMES.filter(x => ['champignons', 'epinards', 'courgette', 'poivron', 'tomates'].includes(x.ing.id))), f = p(FROMAGES), o = huile(0.5, 'c. à café');
      return { title: `Omelette ${v.ing.name} et ${f.ing.name}`, foods: [OEUFS, v, f, o, sel], minutes: 15, equipment: ['une poêle', 'un bol', 'une fourchette'],
        steps: [sautee(v, o), "Casse {oeufs} dans un bol, sale, poivre et bats à la fourchette.", "Verse sur les légumes, baisse le feu. Quand les bords sont pris (2 à 3 minutes), ajoute {" + f.ing.id + "} sur une moitié.", "Plie l'omelette en deux, laisse 1 minute et glisse dans l'assiette. Pour 4 portions, fais 2 omelettes à la suite."] }; },
    p => soupe(p),
  ],
  'diner': [
    p => { const l = p(LEGUMINEUSES.filter(x => !['falafels', 'edamame'].includes(x.ing.id))), v = p(LEGUMES.filter(x => ['courgette', 'aubergine', 'poivron', 'carotte', 'courge-butternut', 'chou-fleur', 'epinards'].includes(x.ing.id))), c = p([CEREALES[0], CEREALES[2], CEREALES[3]]);
      const o = huile(0.5, 'c. à soupe', 'huile'), ognon = F('oignon', 'oignon', 0.5, 'pièce'), curry = F('curry', 'curry en poudre', 0.5, 'c. à soupe'), extra: Food[] = [], eau = F('eau', 'eau', 100, 'ml');
      return { title: `Curry de ${l.ing.name.split(' (')[0]} et ${v.ing.name}, ${c.ing.name.split(' (')[0]}`, foods: [l, v, c, coco, o, ognon, curry, eau, ...extra], minutes: 40, equipment: ['un grand faitout', 'une casserole', 'une passoire', 'un couteau'],
        steps: ['Épluche {oignon} et coupe-les en petits dés.', 'Fais chauffer {huile} dans le faitout sur feu moyen, ajoute l\'oignon et cuis 5 minutes jusqu\'à ce qu\'il soit translucide. Ajoute {curry} et remue 1 minute.', `Lave {${v.ing.id}} et coupe-les en morceaux de 2 cm. Ajoute-les avec {coco} et {eau}. Sale. Couvre et cuis 15 minutes à frémissement.`, legume(l, extra) + ' Ajoute-le au curry pour les 5 dernières minutes.', cereal(c, extra), `Sers le curry sur {${c.ing.id}}.`] }; },
    p => { const v = p(LEGUMES.filter(x => ['courgette', 'brocoli', 'chou-fleur', 'champignons', 'poivron'].includes(x.ing.id))), c = p([CEREALES[4], CEREALES[3], CEREALES[0]]), f = p(FROMAGES), b = F('beurre', 'beurre', 5, 'g'), extra: Food[] = [];
      return { title: `Gratin de ${v.ing.name} et ${c.ing.name.split(' (')[0]}`, foods: [v, c, f, creme, b, sel, ...extra], minutes: 50, equipment: ['une casserole', 'une passoire', 'un plat à gratin'],
        steps: [OVEN + ' Beurre le plat avec {beurre}.', `Lave {${v.ing.id}} et coupe-les en petits morceaux de 1 cm.`, cereal(c, extra).replace('cuis ', 'cuis (2 minutes de moins que le temps du paquet) '), `Mélange dans le plat les féculents, les légumes, {creme}, la moitié de {${f.ing.id}}, sel et poivre.`, `Parsème du reste de fromage et enfourne 15 à 20 minutes, jusqu'à ce que le dessus soit doré.`] }; },
    p => bowl(p, 40),
    p => soupe(p),
    p => { const l = p(LEGUMINEUSES.filter(x => ['haricots-rouges', 'haricots-blancs', 'pois-chiches', 'lentilles-vertes', 'tofu'].includes(x.ing.id))), c = p(CRUDITES), extra: Food[] = [], av = F('avocat', 'avocat', 0.5, 'pièce', ['lipides', 'fibres']), cu = F('cumin', 'cumin en poudre', 0.25, 'c. à café');
      return { title: `Tacos ${l.ing.name.split(' (')[0]}, ${c.ing.name} et avocat`, foods: [F('galettes', 'galette de maïs', 2, 'pièce', ['glucides'], 'galettes de maïs'), l, c, av, FROMAGES[4], cu, ...extra], minutes: 25, equipment: ['une poêle', 'un couteau', 'un bol'],
        steps: [legume(l, extra) + ' Réchauffe-les 5 minutes à la poêle avec {cumin} en écrasant quelques morceaux avec le dos d\'une cuillère.', `Lave et coupe {${c.ing.id}}.`, 'Écrase {avocat} dans un bol avec un filet de citron et du sel.', 'Réchauffe {galettes} 30 secondes par face dans une poêle sèche.', `Garnis chaque galette : {${l.ing.id}}, avocat, {${c.ing.id}} et {comte}.`] }; },
  ],
  'dessert': [
    p => { const f = p(FRUITS.filter(x => ['pomme', 'poire', 'peche', 'banane'].includes(x.ing.id))), e = p(EPICES), l = p(LAITIERS), c = p(CROQUANTS.slice(1, 4)); return { title: `${cap(f.ing.name)} rôti à la ${e.ing.name}, ${l.ing.name} et ${c.ing.name}`, foods: [f, e, l, c], minutes: 30, equipment: ['un plat allant au four', 'un couteau'],
      steps: ['Préchauffe le four à 180 °C.', `Lave {${f.ing.id}}, coupe-les en deux, retire le cœur ou le noyau. Mets-les dans le plat, face coupée vers le haut, et saupoudre de {${e.ing.id}}.`, 'Enfourne 20 minutes, jusqu\'à ce qu\'ils soient tendres sous la pointe d\'un couteau.', `Sers tiède avec {${l.ing.id}} et {${c.ing.id}} concassés.`] }; },
    p => { const d = p(DOUCEURS.slice(0, 3)), c = p(CROQUANTS.slice(1, 4)), o = F('beurre', 'beurre', 5, 'g'); return { title: `Bananes poêlées, ${d.ing.name} et ${c.ing.name}`, foods: [FRUITS[0], d, c, o], minutes: 10, equipment: ['une poêle', 'une spatule'],
      steps: ['Pèle {banane} et coupe-les en rondelles de 1 cm.', 'Fais fondre {beurre} dans la poêle sur feu moyen, ajoute les bananes et laisse dorer 2 minutes par face sans trop remuer.', `Ajoute {${d.ing.id}} et {${c.ing.id}} concassés.`] }; },
    p => { const f = p(FRUITS), d = p(DOUCEURS); return { title: `Yaourt grec, ${f.ing.name} et ${d.ing.name}`, foods: [LAITIERS[1], f, d], minutes: 5, equipment: ['4 coupes', 'un couteau'], steps: ['Mets {yaourt-grec} dans les coupes.', prepFruit(f), `Ajoute les fruits et {${d.ing.id}}.`] }; },
    p => { const f = p(FRUITS), c = p(CROQUANTS.slice(1, 4)); return { title: `Chocolat noir, ${f.ing.name} et ${c.ing.name}`, foods: [CHOCO, f, c], minutes: 5, equipment: ['une assiette'], steps: ['Dispose {chocolat} en carrés dans une assiette.', prepFruit(f), `Ajoute les fruits et {${c.ing.id}}.`] }; },
    p => { const e = p(EPICES), f = p(FRUITS.filter(x => ['pomme', 'poire', 'banane', 'peche', 'fruits-rouges'].includes(x.ing.id))), riz = F('riz', 'riz rond (cru)', 25, 'g', ['glucides']), l = F('lait', 'lait', 200, 'ml', ['calcium']), m = F('miel', 'miel', 1, 'c. à café', ['glucides']); return { title: `Riz au lait ${e.ing.name} et ${f.ing.name}`, foods: [riz, l, f, e, m], minutes: 40, equipment: ['une casserole', 'une cuillère en bois'],
      steps: ['Verse {lait} dans la casserole avec {riz} et chauffe à feu doux.', 'Laisse cuire 25 à 30 minutes en remuant souvent, surtout vers la fin pour que ça ne colle pas, jusqu\'à ce que le riz soit tendre et crémeux.', `Parfume avec {${e.ing.id}}, sucre avec {miel}.`, prepFruit(f), 'Sers tiède avec les fruits.'] }; },
  ],
};

/** Dédoublonne par identifiant (un même aliment n'apparaît qu'une fois, avec la quantité la plus grande). */
function uniq(foods: Food[]): Food[] {
  const m = new Map<string, Food>();
  for (const f of foods) { const old = m.get(f.ing.id); if (!old || f.ing.per > old.ing.per) m.set(f.ing.id, f); }
  return [...m.values()];
}

export function generateRecipe(category: CategoryId, seed: number): Recipe {
  const r = rng(seed, category);
  const p: Pick = <T>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  EXTRA = [];
  const g = p(TEMPLATES[category])(p);
  const foods = uniq([...g.foods, ...EXTRA]);
  return makeRecipe({ id: `g:${category}:${seed}`, category, title: cap(g.title), minutes: g.minutes, items: foods.map(f => f.ing), steps: g.steps, equipment: g.equipment, contains: containsOf(foods) });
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
