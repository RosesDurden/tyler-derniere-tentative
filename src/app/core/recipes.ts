import { DEFAULT_PORTIONS, Ing, ing as i, renderIngredients, renderSteps } from './cooking';

export type CategoryId = 'petit-dejeuner' | 'collation' | 'avant-sport' | 'dejeuner' | 'diner' | 'dessert';
/** `items` : quantités par portion. `ingredients` et `steps` : déjà écrits pour DEFAULT_PORTIONS (4) ; `rawSteps` garde les {id} pour recalculer. */
export interface Recipe {
  id: string; category: CategoryId; title: string; minutes: number;
  ingredients: string[]; steps: string[]; items: Ing[]; rawSteps: string[]; equipment: string[];
  tip?: string; contains: string; serves: number;
}

export const CATEGORIES: readonly { id: CategoryId; label: string }[] = [
  { id: 'petit-dejeuner', label: 'Petit déj' },
  { id: 'collation', label: 'Collation' },
  { id: 'avant-sport', label: 'Avant le sport' },
  { id: 'dejeuner', label: 'Déjeuner' },
  { id: 'diner', label: 'Dîner' },
  { id: 'dessert', label: 'Dessert' },
];

/** Construit une recette complète, déjà calculée pour 4 portions (2 personnes × 2 repas). */
export function makeRecipe(r: { id: string; category: CategoryId; title: string; minutes: number; items: Ing[]; steps: string[]; equipment: string[]; tip?: string; contains: string }): Recipe {
  return { ...r, rawSteps: r.steps, ingredients: renderIngredients(r.items, DEFAULT_PORTIONS), steps: renderSteps(r.steps, r.items, DEFAULT_PORTIONS), serves: DEFAULT_PORTIONS };
}

/** Recalcule ingrédients et étapes pour un autre nombre de portions. */
export function forPortions(r: Recipe, portions: number): { ingredients: string[]; steps: string[] } {
  return { ingredients: renderIngredients(r.items, portions), steps: renderSteps(r.rawSteps, r.items, portions) };
}

const R = (id: string, category: CategoryId, title: string, minutes: number, items: Ing[], equipment: string[], steps: string[], tip?: string): Recipe =>
  makeRecipe({ id, category, title, minutes, items, steps, equipment, tip, contains: CONTAINS[id] ?? '' });

/** Ce que chaque recette apporte, en mots (jamais de calories) : de quoi choisir selon l'envie et le moment. */
const CONTAINS: Record<string, string> = {
  'porridge': 'Glucides (flocons, banane), un peu de protéines (lait), fibres.',
  'oeufs-avocat': 'Protéines (œufs), lipides de qualité (avocat), glucides et fibres (pain complet).',
  'skyr-fruits': 'Protéines (skyr), glucides (fruits, granola), calcium.',
  'pancakes': 'Glucides (banane, flocons), protéines (œufs), potassium.',
  'pomme-cacahuete': 'Glucides et fibres (pomme), lipides et protéines (cacahuète).',
  'houmous': 'Protéines végétales et fibres (pois chiches), glucides (pita), vitamines (légumes).',
  'fromage-blanc': 'Protéines et calcium (fromage blanc), lipides de qualité (noix), glucides (miel).',
  'fruits-secs': 'Lipides de qualité (fruits à coque), glucides (fruits secs), fer, plaisir (chocolat).',
  'banane-tartine': 'Glucides faciles à digérer (banane, pain), un peu de protéines et de lipides.',
  'yaourt-flocons': 'Glucides (flocons, miel), protéines et calcium (yaourt).',
  'tartine-miel': 'Glucides rapides (miel) et plus lents (pain complet).',
  'smoothie': 'Glucides (banane, flocons), protéines et calcium (lait), liquide.',
  'bowl-quinoa': 'Protéines végétales (quinoa, pois chiches), glucides, fibres, lipides (huile, tahini), fer.',
  'omelette': 'Protéines (œufs, fromage), lipides, vitamines et fibres (champignons, salade).',
  'wrap-falafels': 'Glucides (galette), protéines végétales et fibres (falafels), calcium (yaourt), vitamines.',
  'pates-pesto': 'Glucides (pâtes), protéines et calcium (mozzarella), lipides (pesto, huile), vitamines.',
  'curry-lentilles': 'Protéines végétales et fer (lentilles), glucides (riz), lipides (coco), fibres.',
  'gratin-pates': 'Glucides (pâtes), calcium et protéines (fromage, crème), fibres et vitamines (légumes).',
  'shakshuka': 'Protéines (œufs), vitamines (tomates, poivron), glucides (pain), fibres.',
  'tacos-haricots': 'Protéines végétales et fibres (haricots), glucides (galettes, maïs), lipides de qualité (avocat), calcium.',
  'mousse-chocolat': 'Protéines (œufs), lipides (chocolat), fer, plaisir.',
  'crumble': 'Glucides (pomme, farine, sucre), lipides (beurre), fibres, plaisir.',
  'yaourt-miel-noix': 'Protéines et calcium (yaourt), lipides de qualité (noix), glucides (miel).',
  'crepes': 'Glucides (farine, sucre), protéines et calcium (œufs, lait), plaisir.',
};

/** Idées végétariennes (ni viande, ni poisson), pour 4 portions : 2 personnes × 2 repas. Des idées, jamais des règles : pas de calories, pas de morale. */
export const RECIPES: readonly Recipe[] = [
  R('porridge', 'petit-dejeuner', 'Porridge banane-cannelle', 10,
    [i('flocons', "flocons d'avoine", 40, 'g'), i('lait', 'lait (ou boisson végétale)', 200, 'ml'), i('banane', 'banane', 1, 'pièce'), i('cannelle', 'cannelle', 0.25, 'c. à café'), i('miel', 'miel', 1, 'c. à café')],
    ['une casserole moyenne', 'une cuillère en bois', 'un bol', 'une fourchette'],
    ['Verse {lait} et {flocons} dans la casserole.', "Mets sur feu moyen et remue avec la cuillère en bois pendant 5 minutes, jusqu'à ce que ce soit épais et crémeux. Si ça colle au fond, baisse le feu.", 'Pendant ce temps, pèle {banane} et écrase-les à la fourchette dans un bol.', 'Répartis le porridge dans 4 bols, ajoute la banane écrasée, {cannelle} et {miel}.'],
    'Reste du porridge ? Il se réchauffe le lendemain avec un peu de lait.'),
  R('oeufs-avocat', 'petit-dejeuner', "Œufs brouillés et toast à l'avocat", 15,
    [i('oeufs', 'œuf', 2, 'pièce'), i('pain', 'pain complet', 2, 'tranche'), i('avocat', 'avocat', 0.5, 'pièce'), i('citron', 'citron', 1, 'filet'), i('beurre', 'beurre', 5, 'g'), i('sel', 'sel et poivre', 0, 'au goût')],
    ['une poêle', 'un grille-pain (ou le four)', 'un bol', 'une fourchette', 'une spatule'],
    ["Mets {pain} à griller. Pendant ce temps, coupe {avocat} en deux, retire le noyau avec une cuillère et écrase la chair dans un bol avec {citron}, du sel et du poivre.", "Casse {oeufs} dans un bol, ajoute une pincée de sel et bats-les à la fourchette.", "Fais fondre {beurre} dans la poêle sur feu doux. Verse les œufs et remue doucement avec la spatule pendant 2 à 3 minutes, jusqu'à ce qu'ils soient pris mais encore brillants. Retire du feu : ils finissent de cuire seuls.", "Tartine les toasts d'avocat et pose les œufs dessus."],
    'Feu doux = œufs crémeux. Feu fort = œufs secs.'),
  R('skyr-fruits', 'petit-dejeuner', 'Skyr, fruits rouges et granola', 5,
    [i('skyr', 'skyr nature', 150, 'g'), i('fruits', 'fruits rouges', 80, 'g'), i('granola', 'granola', 30, 'g'), i('miel', 'miel', 1, 'c. à café')],
    ['4 bols', 'une cuillère'],
    ['Répartis {skyr} dans 4 bols.', "Rince {fruits} à l'eau froide et égoutte-les (s'ils sont surgelés, laisse-les décongeler 10 minutes).", "Ajoute les fruits, puis {granola} au dernier moment pour qu'il reste croustillant.", 'Termine avec {miel}.']),
  R('pancakes', 'petit-dejeuner', 'Pancakes à la banane', 20,
    [i('banane', 'banane', 1, 'pièce'), i('oeufs', 'œuf', 1, 'pièce'), i('flocons', "flocons d'avoine", 40, 'g'), i('levure', 'levure chimique', 0.25, 'c. à café'), i('beurre', 'beurre', 5, 'g')],
    ['un mixeur ou un grand bol et une fourchette', 'une poêle', 'une spatule'],
    ["Pèle {banane} et mets-les dans le mixeur (ou écrase-les à la fourchette dans un grand bol).", "Ajoute {oeufs}, {flocons} et {levure}. Mixe (ou mélange énergiquement) jusqu'à obtenir une pâte épaisse.", "Fais chauffer la poêle sur feu moyen avec un peu de {beurre}. Verse un petit tas de pâte (environ une grosse cuillère à soupe).", "Cuis 2 minutes, jusqu'à ce que des bulles apparaissent à la surface, retourne avec la spatule et cuis encore 1 à 2 minutes. Recommence en rajoutant un peu de beurre quand il faut."],
    'Délicieux avec du miel ou du fromage blanc.'),

  R('pomme-cacahuete', 'collation', 'Pomme et beurre de cacahuète', 5,
    [i('pomme', 'pomme', 1, 'pièce'), i('cacahuete', 'beurre de cacahuète', 1, 'c. à soupe')],
    ['un couteau', 'une planche', 'un petit bol'],
    ['Lave {pomme}. Coupe-les en quartiers sur la planche et retire le cœur avec la pointe du couteau.', 'Mets {cacahuete} dans un petit bol.', 'Trempe les quartiers dedans.']),
  R('houmous', 'collation', 'Houmous, légumes croquants et pita', 10,
    [i('houmous', 'houmous', 45, 'g'), i('carotte', 'carotte', 1, 'pièce'), i('concombre', 'concombre', 0.25, 'pièce'), i('pita', 'pain pita', 1, 'pièce')],
    ['un couteau', 'une planche', 'un éplucheur', 'un bol'],
    ["Épluche {carotte}. Coupe-les en bâtonnets de la taille d'un doigt.", 'Lave {concombre}, coupe-le en deux dans la longueur puis en bâtonnets.', 'Réchauffe {pita} 1 minute au grille-pain ou à la poêle sèche, puis coupe-les en triangles.', 'Mets {houmous} dans un bol et trempe tout dedans.']),
  R('fromage-blanc', 'collation', 'Fromage blanc, noix et miel', 5,
    [i('fromage-blanc', 'fromage blanc', 125, 'g'), i('noix', 'noix', 20, 'g'), i('miel', 'miel', 1, 'c. à café')],
    ['4 bols', 'un couteau'],
    ['Répartis {fromage-blanc} dans 4 bols.', 'Écrase un peu {noix} avec le plat du couteau pour les casser en morceaux.', 'Ajoute les noix, puis {miel}.']),
  R('fruits-secs', 'collation', 'Fruits secs et carré de chocolat', 3,
    [i('amandes', 'amandes ou noisettes', 20, 'g'), i('raisins', 'raisins secs ou abricots secs', 25, 'g'), i('chocolat', 'chocolat noir', 15, 'g')],
    ['un petit bol'],
    ['Mets {amandes} et {raisins} dans un bol.', 'Casse {chocolat} en carrés et ajoute-les.']),

  R('banane-tartine', 'avant-sport', 'Banane et tartine de beurre de cacahuète', 5,
    [i('banane', 'banane', 1, 'pièce'), i('pain', 'pain', 1, 'tranche'), i('cacahuete', 'beurre de cacahuète', 1, 'c. à soupe')],
    ['un couteau'],
    ['Étale {cacahuete} sur {pain} avec le couteau.', 'Pèle {banane}.', "Mange le tout 45 à 90 minutes avant de bouger : assez tôt pour digérer, assez tard pour avoir de l'énergie."],
    'Facile à digérer, pratique à emporter.'),
  R('yaourt-flocons', 'avant-sport', 'Yaourt, flocons et miel', 5,
    [i('yaourt', 'yaourt nature', 125, 'g'), i('flocons', "flocons d'avoine", 30, 'g'), i('miel', 'miel', 1, 'c. à café')],
    ['4 bols', 'une cuillère'],
    ['Mets {yaourt} dans les bols.', 'Ajoute {flocons} et mélange.', 'Termine avec {miel}. Mange 45 à 90 minutes avant de bouger.']),
  R('tartine-miel', 'avant-sport', 'Tartine de miel et pain complet', 3,
    [i('pain', 'pain complet', 2, 'tranche'), i('beurre', 'beurre', 5, 'g'), i('miel', 'miel', 1, 'c. à soupe')],
    ['un grille-pain (ou une poêle)', 'un couteau'],
    ['Grille {pain} 2 minutes.', 'Étale {beurre} tant que le pain est chaud, il fond mieux.', 'Ajoute {miel}.']),
  R('smoothie', 'avant-sport', 'Smoothie banane-lait-flocons', 5,
    [i('banane', 'banane', 1, 'pièce'), i('lait', 'lait (ou boisson végétale)', 250, 'ml'), i('flocons', "flocons d'avoine", 20, 'g'), i('cannelle', 'cannelle', 0.25, 'c. à café')],
    ['un blender', 'des verres'],
    ['Pèle {banane} et coupe-les en gros morceaux.', 'Mets-les dans le blender avec {lait}, {flocons} et {cannelle}.', "Mixe 30 secondes, jusqu'à ce que ce soit lisse, puis verse dans les verres."]),

  R('bowl-quinoa', 'dejeuner', 'Bowl quinoa, pois chiches et légumes rôtis', 40,
    [i('quinoa', 'quinoa', 60, 'g'), i('pois-chiches', 'pois chiches (boîte, égouttés)', 120, 'g'), i('courgette', 'courgette', 0.5, 'pièce'), i('poivron', 'poivron', 0.5, 'pièce'), i('huile', "huile d'olive", 0.5, 'c. à soupe'),
     i('tahini', 'purée de sésame (tahini)', 0.5, 'c. à soupe'), i('citron', 'citron (jus)', 0.25, 'pièce'), i('eau-sauce', 'eau', 1, 'c. à soupe'), i('sel', 'sel et poivre', 0, 'au goût')],
    ['une plaque de four', 'du papier cuisson', 'une grande casserole', 'une passoire', 'un petit bol'],
    ["Préchauffe le four à 200 °C. Lave {courgette} et {poivron} ; coupe la courgette en demi-rondelles de 1 cm et le poivron en lanières. Étale sur la plaque couverte de papier cuisson.", "Arrose avec {huile}, ajoute sel et poivre et mélange avec les mains. Enfourne 20 minutes, en remuant à mi-cuisson.", "Pendant ce temps, rince {quinoa} dans une passoire à l'eau froide (ça enlève l'amertume). Porte une grande casserole d'eau salée à ébullition, ajoute le quinoa et cuis 12 minutes. Égoutte.", "Ouvre la boîte, égoutte {pois-chiches} et rince-les à l'eau froide.", "Sauce : dans un petit bol, mélange {tahini}, {citron} et {eau-sauce} avec une fourchette jusqu'à une texture crémeuse.", "Dans chaque bol, mets le quinoa, les pois chiches, les légumes rôtis, et nappe de sauce."],
    'Les légumes rôtis se conservent 3 jours au frigo.'),
  R('omelette', 'dejeuner', 'Omelette champignons-fromage et salade', 20,
    [i('oeufs', 'œuf', 3, 'pièce'), i('champignons', 'champignons de Paris', 60, 'g'), i('fromage', 'fromage râpé', 20, 'g'), i('salade', 'salade verte', 1, 'poignée'), i('huile', "huile d'olive", 0.5, 'c. à café'), i('vinaigrette', 'vinaigrette (huile, vinaigre, moutarde)', 1, 'c. à soupe'), i('sel', 'sel et poivre', 0, 'au goût')],
    ['une poêle', 'un grand bol', 'un fouet ou une fourchette', 'un couteau'],
    ["Essuie {champignons} avec un papier humide (ne les trempe pas) et coupe-les en lamelles.", "Fais chauffer la poêle sur feu moyen avec {huile}. Fais revenir les champignons 5 minutes, jusqu'à ce qu'ils soient dorés. Sale un peu.", "Casse {oeufs} dans le bol, ajoute sel et poivre et bats-les.", "Verse les œufs sur les champignons, baisse le feu. Quand les bords sont pris (2 à 3 minutes), ajoute {fromage} sur une moitié.", "Plie l'omelette en deux avec la spatule, laisse 1 minute puis glisse-la dans l'assiette.", "Sers avec {salade} assaisonnée de {vinaigrette}."],
    "Pour 4 portions, fais 2 omelettes à la suite : une poêle ne peut pas tout cuire d'un coup."),
  R('wrap-falafels', 'dejeuner', 'Wrap falafels et sauce yaourt', 20,
    [i('galettes', 'galette de blé (tortilla)', 1, 'pièce', 'galettes de blé (tortillas)'), i('falafels', 'falafel', 4, 'pièce'), i('crudites', 'crudités (tomate, concombre, salade)', 1, 'poignée'),
     i('yaourt', 'yaourt nature', 60, 'g'), i('ail', 'ail', 0.25, 'gousse'), i('citron', 'citron', 1, 'filet'), i('sel', 'sel', 0, 'au goût')],
    ['un four ou une poêle', 'un petit bol', 'un couteau'],
    ["Réchauffe {falafels} : 8 minutes au four à 200 °C, ou 5 minutes à la poêle avec une cuillère d'huile en les retournant.", "Sauce : épluche {ail}, écrase-le avec le plat du couteau et hache-le très fin. Mélange avec {yaourt}, {citron} et du sel.", "Lave et coupe {crudites} en petits morceaux.", "Réchauffe les galettes 20 secondes à la poêle sèche (elles seront souples à rouler).", "Sur chaque galette, étale de la sauce, ajoute les crudités et les falafels écrasés un peu, puis roule serré en repliant le bas."]),
  R('pates-pesto', 'dejeuner', 'Pâtes au pesto, tomates cerises et mozzarella', 20,
    [i('pates', 'pâtes', 90, 'g'), i('pesto', 'pesto (pot)', 1, 'c. à soupe'), i('tomates', 'tomates cerises', 60, 'g'), i('mozzarella', 'mozzarella', 60, 'g'), i('sel', 'sel', 0, 'au goût')],
    ['une grande casserole', 'une passoire', 'un couteau'],
    ["Remplis une grande casserole d'eau (environ 1 litre pour 100 g de pâtes) et porte à ébullition. Ajoute une bonne poignée de gros sel.", "Verse {pates} et cuis selon le paquet (en général 9 à 11 minutes). Remue de temps en temps pour qu'elles ne collent pas. Goûte une pâte : elle doit être tendre mais encore ferme.", "Pendant ce temps, coupe {tomates} en deux et {mozzarella} en petits cubes.", "Garde une tasse d'eau de cuisson, puis égoutte les pâtes.", "Remets les pâtes dans la casserole hors du feu, ajoute {pesto} et un peu d'eau de cuisson pour que ça nappe bien. Ajoute tomates et mozzarella, mélange et sers."]),

  R('curry-lentilles', 'diner', 'Curry de lentilles corail et lait de coco', 35,
    [i('lentilles', 'lentilles corail', 60, 'g'), i('coco', 'lait de coco', 100, 'ml'), i('eau', 'eau', 200, 'ml'), i('oignon', 'oignon', 0.5, 'pièce'), i('ail', 'ail', 0.5, 'gousse'),
     i('curry', 'curry en poudre', 0.5, 'c. à soupe'), i('huile', 'huile', 0.5, 'c. à soupe'), i('riz', 'riz basmati (cru)', 70, 'g'), i('citron', 'citron', 1, 'filet'), i('sel', 'sel', 0, 'au goût')],
    ['une grande casserole ou un faitout', 'une cuillère en bois', 'une casserole pour le riz', 'une passoire', 'un couteau'],
    ["Épluche {oignon} (coupe les deux bouts, retire la peau) et coupe-les en petits dés. Épluche {ail} et hache-le.", "Fais chauffer {huile} dans le faitout sur feu moyen. Ajoute l'oignon et cuis 5 minutes en remuant, jusqu'à ce qu'il soit translucide. Ajoute l'ail et {curry} et remue 1 minute.", "Rince {lentilles} dans une passoire jusqu'à ce que l'eau soit claire. Ajoute-les dans le faitout avec {coco} et {eau}. Sale.", "Porte à frémissement, baisse le feu et cuis 15 minutes en remuant de temps en temps, jusqu'à ce que les lentilles fondent en purée épaisse. Si ça colle, ajoute un peu d'eau.", "Pendant ce temps, cuis {riz} dans une casserole d'eau bouillante salée 10 à 12 minutes, puis égoutte.", "Termine le curry avec {citron}, goûte et rectifie le sel. Sers sur le riz."],
    'Se garde 3 jours au frigo et se réchauffe très bien.'),
  R('gratin-pates', 'diner', 'Gratin de pâtes aux légumes', 45,
    [i('pates', 'pâtes', 80, 'g'), i('courgette', 'courgette', 0.5, 'pièce'), i('creme', 'crème', 40, 'ml'), i('fromage', 'fromage râpé', 40, 'g'), i('beurre', 'beurre', 5, 'g'), i('sel', 'sel et poivre', 0, 'au goût')],
    ['une grande casserole', 'une passoire', 'un plat à gratin', 'un couteau'],
    ["Préchauffe le four à 200 °C. Beurre le plat avec {beurre}.", "Lave {courgette} et coupe-les en petits dés de 1 cm.", "Cuis {pates} dans une grande casserole d'eau bouillante salée 2 minutes de moins que le temps du paquet. Ajoute les dés de courgette dans la même eau pour les 3 dernières minutes. Égoutte.", "Dans le plat, mélange pâtes, courgettes, {creme}, la moitié de {fromage}, sel et poivre.", "Parsème du reste de fromage et enfourne 15 minutes, jusqu'à ce que le dessus soit doré."]),
  R('shakshuka', 'diner', 'Shakshuka : œufs pochés à la tomate', 30,
    [i('tomates', 'tomates concassées (boîte de 400 g)', 0.5, 'pièce', 'boîtes de tomates concassées (400 g)'), i('oignon', 'oignon', 0.5, 'pièce'), i('poivron', 'poivron', 0.5, 'pièce'), i('ail', 'ail', 0.5, 'gousse'),
     i('oeufs', 'œuf', 1, 'pièce'), i('cumin', 'cumin en poudre', 0.25, 'c. à café'), i('huile', "huile d'olive", 0.5, 'c. à soupe'), i('pain', 'pain', 1, 'tranche'), i('sel', 'sel et poivre', 0, 'au goût')],
    ['une grande poêle avec couvercle', 'un couteau', 'une planche'],
    ["Épluche {oignon} et coupe-les en dés. Lave {poivron}, retire les graines et coupe en petits cubes. Épluche et hache {ail}.", "Fais chauffer {huile} dans la poêle sur feu moyen. Ajoute oignon et poivron et cuis 7 minutes en remuant. Ajoute l'ail et {cumin}, remue 1 minute.", "Verse {tomates}, sale, poivre. Laisse mijoter 10 minutes à feu doux : la sauce doit épaissir.", "Fais des creux avec une cuillère et casse {oeufs} dedans, un par creux. Couvre et cuis 5 minutes : les blancs doivent être pris, les jaunes encore un peu souples.", "Sers directement dans la poêle avec {pain} pour saucer."]),
  R('tacos-haricots', 'diner', 'Tacos aux haricots noirs et avocat', 25,
    [i('galettes', 'galette de maïs ou de blé', 2, 'pièce', 'galettes de maïs ou de blé'), i('haricots', 'haricots noirs (boîte, égouttés)', 100, 'g'), i('mais', 'maïs (boîte, égoutté)', 40, 'g'), i('avocat', 'avocat', 0.5, 'pièce'),
     i('fromage', 'fromage râpé', 20, 'g'), i('cumin', 'cumin en poudre', 0.25, 'c. à café'), i('citron', 'citron', 1, 'filet'), i('sel', 'sel', 0, 'au goût')],
    ['une poêle', 'une passoire', 'un couteau', 'un bol'],
    ["Ouvre les boîtes, égoutte {haricots} et {mais}, rince-les à l'eau froide.", "Mets-les dans la poêle sur feu moyen avec {cumin} et un peu de sel. Chauffe 5 minutes en remuant, en écrasant quelques haricots avec le dos d'une cuillère.", "Coupe {avocat} en deux, retire le noyau, écrase la chair dans un bol avec {citron} et du sel.", "Réchauffe les galettes 30 secondes par face dans une poêle sèche.", "Garnis chaque galette : haricots, avocat, {fromage}."]),

  R('mousse-chocolat', 'dessert', 'Mousse au chocolat', 30,
    [i('chocolat', 'chocolat noir (pâtissier)', 50, 'g'), i('oeufs', 'œuf', 1.5, 'pièce'), i('sel', 'sel', 0.25, 'pincée')],
    ['une casserole et un bol allant dessus (bain-marie)', 'un fouet', 'un batteur électrique ou beaucoup de patience', 'un grand bol', 'des ramequins'],
    ["Sépare les blancs des jaunes de {oeufs} : casse l'œuf, passe le jaune d'une demi-coquille à l'autre au-dessus d'un bol pour laisser tomber le blanc. Pas de trace de jaune dans les blancs, sinon ils ne montent pas.", "Casse {chocolat} en morceaux dans un bol posé sur une casserole d'eau qui frémit (sans toucher l'eau). Laisse fondre en remuant, puis retire du feu et laisse tiédir 2 minutes.", "Ajoute les jaunes un à un au chocolat en mélangeant vite.", "Monte les blancs en neige avec {sel} : ils doivent tenir sur le fouet quand tu le retournes.", "Incorpore d'abord une cuillère de blancs au chocolat pour l'assouplir, puis le reste, doucement, en soulevant avec une spatule (sans écraser).", "Verse dans les ramequins et laisse prendre au moins 3 heures au frais."]),
  R('crumble', 'dessert', 'Crumble pommes-cannelle', 55,
    [i('pommes', 'pomme', 1, 'pièce'), i('cannelle', 'cannelle', 0.25, 'c. à café'), i('farine', 'farine', 25, 'g'), i('beurre', 'beurre (froid)', 17.5, 'g'), i('sucre', 'sucre', 17.5, 'g')],
    ['un plat à gratin', 'un couteau', 'un saladier'],
    ["Préchauffe le four à 180 °C.", "Épluche {pommes}, coupe-les en quatre, retire le cœur et coupe en dés de 2 cm. Mets-les dans le plat avec {cannelle}.", "Dans le saladier, mélange {farine}, {sucre} et {beurre} coupé en petits cubes. Du bout des doigts, frotte jusqu'à obtenir des miettes grossières (pas une pâte).", "Répartis les miettes sur les pommes sans tasser.", "Enfourne 30 minutes, jusqu'à ce que le dessus soit doré et que ça bouillonne sur les bords. Laisse tiédir 10 minutes."]),
  R('yaourt-miel-noix', 'dessert', 'Yaourt grec, miel et noix', 5,
    [i('yaourt', 'yaourt grec', 125, 'g'), i('miel', 'miel', 1, 'c. à soupe'), i('noix', 'noix', 15, 'g')],
    ['4 coupes', 'un couteau'],
    ['Mets {yaourt} dans les coupes.', 'Concasse {noix} grossièrement.', 'Ajoute {miel} et les noix.']),
  R('crepes', 'dessert', 'Crêpes sucrées', 40,
    [i('farine', 'farine', 62.5, 'g'), i('oeufs', 'œuf', 0.75, 'pièce'), i('lait', 'lait', 125, 'ml'), i('beurre', 'beurre fondu', 5, 'g'), i('garniture', 'sucre, confiture ou chocolat', 0, 'au goût')],
    ['un grand saladier', 'un fouet', 'une poêle', 'une louche', 'une spatule'],
    ["Mets {farine} dans le saladier, fais un creux au milieu et casse {oeufs} dedans.", "Verse le lait peu à peu ({lait}) en fouettant du centre vers l'extérieur pour éviter les grumeaux. Ajoute {beurre}.", "Laisse reposer 15 minutes si tu peux (la pâte sera plus souple).", "Chauffe la poêle sur feu moyen-vif, avec une noisette de beurre au début seulement. Verse une louche de pâte et incline la poêle pour la répartir.", "Cuis 1 minute 30 jusqu'à ce que les bords se détachent, retourne et cuis encore 1 minute. Empile les crêpes sur une assiette.", "Garnis avec {garniture}."],
    'Se mangent aussi tièdes le lendemain.'),
];

export const recipesFor = (c: CategoryId): Recipe[] => RECIPES.filter(r => r.category === c);
