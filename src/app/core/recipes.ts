export type CategoryId = 'petit-dejeuner' | 'collation' | 'avant-sport' | 'dejeuner' | 'diner' | 'dessert';
export interface Recipe { id: string; category: CategoryId; title: string; minutes: number; ingredients: string[]; steps: string[]; tip?: string; contains: string; serves: number }

export const CATEGORIES: readonly { id: CategoryId; label: string }[] = [
  { id: 'petit-dejeuner', label: 'Petit déj' },
  { id: 'collation', label: 'Collation' },
  { id: 'avant-sport', label: 'Avant le sport' },
  { id: 'dejeuner', label: 'Déjeuner' },
  { id: 'diner', label: 'Dîner' },
  { id: 'dessert', label: 'Dessert' },
];

const R = (id: string, category: CategoryId, title: string, minutes: number, ingredients: string[], steps: string[], tip?: string): Recipe =>
  ({ id, category, title, minutes, ingredients: QUANTITIES[id] ?? ingredients, steps, tip, contains: CONTAINS[id] ?? '', serves: SERVES[id] ?? 1 });

/** Nombre de personnes quand la recette n'est pas pour une seule. */
const SERVES: Record<string, number> = { 'curry-lentilles': 2, 'gratin-pates': 2, 'shakshuka': 2, 'mousse-chocolat': 4, 'crumble': 4, 'crepes': 4 };

/** Ordres de grandeur en mesures de cuisine (poignée, cuillère…), jamais en calories. */
const QUANTITIES: Record<string, string[]> = {
  'porridge': ["flocons d'avoine : 4 cuillères à soupe", 'lait ou boisson végétale : 1 verre', 'banane : 1', 'cannelle : 1 pincée', 'miel : 1 cuillère à café'],
  'oeufs-avocat': ['œufs : 2', 'pain complet : 2 tranches', 'avocat : ½', 'citron : un filet', 'sel, poivre : au goût'],
  'skyr-fruits': ['skyr nature : 1 pot', 'fruits rouges : 1 poignée', 'granola : 2 cuillères à soupe', 'miel : 1 cuillère à café'],
  'pancakes': ['banane : 1', 'œufs : 2', "flocons d'avoine : 4 cuillères à soupe", 'levure : 1 pincée', 'beurre : une noisette pour la poêle'],
  'pomme-cacahuete': ['pomme : 1', 'beurre de cacahuète : 1 cuillère à soupe'],
  'houmous': ['houmous : 3 cuillères à soupe', 'carottes et concombre : 1 poignée de bâtonnets', 'pain pita : 1'],
  'fromage-blanc': ['fromage blanc : 1 pot', 'noix : 1 petite poignée', 'miel : 1 cuillère à café'],
  'fruits-secs': ['amandes ou noisettes : 1 petite poignée', 'raisins secs ou abricots secs : 1 petite poignée', 'chocolat noir : 2 carrés'],
  'banane-tartine': ['banane : 1', 'pain : 1 tranche', 'beurre de cacahuète : 1 cuillère à soupe'],
  'yaourt-flocons': ['yaourt nature : 1 pot', "flocons d'avoine : 3 cuillères à soupe", 'miel : 1 cuillère à café'],
  'tartine-miel': ['pain complet : 2 tranches', 'beurre : une noisette', 'miel : 1 cuillère à soupe'],
  'smoothie': ['banane : 1', 'lait ou boisson végétale : 1 grand verre', "flocons d'avoine : 2 cuillères à soupe", 'cannelle : 1 pincée'],
  'bowl-quinoa': ['quinoa : 3 cuillères à soupe (cru)', 'pois chiches : ½ boîte', 'courgette et poivron : 1 de chaque', "huile d'olive : 1 cuillère à soupe", 'sauce tahini-citron : 1 cuillère à soupe'],
  'omelette': ['œufs : 3', 'champignons : 1 poignée', 'fromage râpé : 1 poignée', 'salade verte : 1 bol', 'vinaigrette : 1 cuillère à soupe'],
  'wrap-falafels': ['galettes de blé : 2', 'falafels : 4 ou 5', 'crudités (tomate, concombre, salade) : 1 poignée', 'yaourt nature, ail, citron : 3 cuillères à soupe de sauce'],
  'pates-pesto': ['pâtes : 1 grosse poignée (crues)', 'pesto : 1 cuillère à soupe', 'tomates cerises : 1 poignée', 'mozzarella : ½ boule'],
  'curry-lentilles': ['lentilles corail : 1 verre', 'lait de coco : 1 petite boîte', 'oignon : 1', 'curry en poudre : 2 cuillères à café', 'riz : 2 poignées (cru)'],
  'gratin-pates': ['pâtes : 2 grosses poignées (crues)', 'brocoli ou courgettes : 2 poignées', 'crème : 6 cuillères à soupe', 'fromage râpé : 2 poignées'],
  'shakshuka': ['tomates en dés : 1 boîte', 'oignon et poivron : 1 de chaque', 'œufs : 4', 'cumin : 1 pincée', 'pain : 2 tranches'],
  'tacos-haricots': ['galettes de maïs ou de blé : 2', 'haricots noirs : 4 cuillères à soupe', 'maïs : 2 cuillères à soupe', 'avocat : ½', 'fromage râpé : 1 poignée'],
  'mousse-chocolat': ['chocolat noir : 200 g', 'œufs : 6', 'sel : 1 pincée'],
  'crumble': ['pommes : 4', 'cannelle : 1 cuillère à café', 'farine : 100 g', 'beurre : 70 g', 'sucre : 70 g'],
  'yaourt-miel-noix': ['yaourt grec : 1 pot', 'miel : 1 cuillère à soupe', 'noix : 1 petite poignée'],
  'crepes': ['farine : 250 g', 'œufs : 3', 'lait : 50 cl', 'beurre fondu : une noisette', 'sucre, confiture ou chocolat : à ta guise'],
};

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

/** Idées végétariennes (ni viande, ni poisson). Des idées, jamais des règles : pas de calories, pas de morale. */
export const RECIPES: readonly Recipe[] = [
  R('porridge', 'petit-dejeuner', 'Porridge banane-cannelle', 7, ['flocons d\'avoine', 'lait ou boisson végétale', '1 banane', 'cannelle', 'miel'],
    ['Chauffe les flocons avec le lait 5 minutes en remuant.', 'Écrase la banane et ajoute-la avec la cannelle.', 'Termine avec un filet de miel.']),
  R('oeufs-avocat', 'petit-dejeuner', 'Œufs brouillés et toast à l\'avocat', 10, ['2 œufs', '2 tranches de pain complet', '1 avocat', 'citron', 'sel, poivre'],
    ['Grille le pain et écrase l\'avocat avec du citron, du sel et du poivre.', 'Fais cuire les œufs brouillés à feu doux.', 'Dresse le tout sur les toasts.']),
  R('skyr-fruits', 'petit-dejeuner', 'Skyr, fruits rouges et granola', 3, ['skyr nature', 'fruits rouges', 'granola', 'miel'],
    ['Mets le skyr dans un bol.', 'Ajoute les fruits et le granola.', 'Un filet de miel si tu aimes.']),
  R('pancakes', 'petit-dejeuner', 'Pancakes à la banane', 15, ['1 banane', '2 œufs', '4 cuillères de flocons d\'avoine', '1 pincée de levure', 'beurre pour la poêle'],
    ['Mixe la banane, les œufs, les flocons et la levure.', 'Fais cuire des petits tas dans la poêle beurrée, 2 minutes par face.'], 'Délicieux avec du miel ou du fromage blanc.'),

  R('pomme-cacahuete', 'collation', 'Pomme et beurre de cacahuète', 2, ['1 pomme', 'beurre de cacahuète'],
    ['Coupe la pomme en quartiers.', 'Trempe dans le beurre de cacahuète.']),
  R('houmous', 'collation', 'Houmous, légumes croquants et pita', 5, ['houmous', 'carottes et concombre en bâtonnets', 'pain pita'],
    ['Coupe les légumes en bâtonnets.', 'Réchauffe le pita et trempe le tout dans le houmous.']),
  R('fromage-blanc', 'collation', 'Fromage blanc, noix et miel', 2, ['fromage blanc', 'noix', 'miel'],
    ['Verse le fromage blanc dans un bol.', 'Ajoute les noix concassées et le miel.']),
  R('fruits-secs', 'collation', 'Fruits secs et carré de chocolat', 1, ['amandes ou noisettes', 'raisins secs ou abricots secs', 'chocolat noir'],
    ['Mélange les fruits secs dans un petit bol.', 'Ajoute un ou deux carrés de chocolat.']),

  R('banane-tartine', 'avant-sport', 'Banane et tartine de beurre de cacahuète', 3, ['1 banane', '1 tranche de pain', 'beurre de cacahuète'],
    ['Tartine le pain de beurre de cacahuète.', 'Mange avec la banane, 45 à 90 minutes avant de bouger.'], 'Facile à digérer, pratique à emporter.'),
  R('yaourt-flocons', 'avant-sport', 'Yaourt, flocons et miel', 3, ['yaourt nature', 'flocons d\'avoine', 'miel'],
    ['Mélange le yaourt et les flocons.', 'Ajoute du miel.']),
  R('tartine-miel', 'avant-sport', 'Tartine de miel et pain complet', 2, ['pain complet', 'beurre', 'miel'],
    ['Beurre le pain.', 'Ajoute le miel.']),
  R('smoothie', 'avant-sport', 'Smoothie banane-lait-flocons', 5, ['1 banane', 'lait ou boisson végétale', '2 cuillères de flocons d\'avoine', 'cannelle'],
    ['Mets tout dans un blender.', 'Mixe 30 secondes et bois tranquillement.']),

  R('bowl-quinoa', 'dejeuner', 'Bowl quinoa, pois chiches et légumes rôtis', 30, ['quinoa', 'pois chiches en boîte', 'courgette et poivron', 'huile d\'olive', 'sauce tahini-citron'],
    ['Fais rôtir les légumes au four avec de l\'huile d\'olive, 20 minutes à 200 °C.', 'Cuis le quinoa selon le paquet.', 'Assemble avec les pois chiches et la sauce tahini-citron.']),
  R('omelette', 'dejeuner', 'Omelette champignons-fromage et salade', 12, ['3 œufs', 'champignons', 'fromage râpé', 'salade verte', 'vinaigrette'],
    ['Fais revenir les champignons 5 minutes.', 'Verse les œufs battus, ajoute le fromage et plie l\'omelette.', 'Sers avec la salade assaisonnée.']),
  R('wrap-falafels', 'dejeuner', 'Wrap falafels et sauce yaourt', 15, ['galettes de blé', 'falafels', 'crudités (tomate, concombre, salade)', 'yaourt nature, ail, citron'],
    ['Réchauffe les falafels.', 'Mélange le yaourt, un peu d\'ail et du citron.', 'Garnis les galettes et roule-les.']),
  R('pates-pesto', 'dejeuner', 'Pâtes au pesto, tomates cerises et mozzarella', 15, ['pâtes', 'pesto', 'tomates cerises', 'mozzarella'],
    ['Cuis les pâtes.', 'Mélange avec le pesto et les tomates coupées.', 'Ajoute la mozzarella en morceaux.']),

  R('curry-lentilles', 'diner', 'Curry de lentilles corail et lait de coco', 25, ['lentilles corail', 'lait de coco', 'oignon', 'curry en poudre', 'riz'],
    ['Fais revenir l\'oignon avec le curry.', 'Ajoute les lentilles, le lait de coco et un peu d\'eau, cuis 15 minutes.', 'Sers sur du riz.']),
  R('gratin-pates', 'diner', 'Gratin de pâtes aux légumes', 35, ['pâtes', 'brocoli ou courgettes', 'crème', 'fromage râpé'],
    ['Cuis les pâtes et les légumes.', 'Mélange avec la crème, dans un plat.', 'Parsème de fromage et gratine 15 minutes à 200 °C.']),
  R('shakshuka', 'diner', 'Shakshuka : œufs pochés à la tomate', 25, ['tomates en dés', 'oignon et poivron', '4 œufs', 'cumin', 'pain'],
    ['Fais revenir l\'oignon et le poivron avec le cumin.', 'Ajoute les tomates, cuis 10 minutes.', 'Casse les œufs dessus et couvre 5 minutes.', 'Sers avec du pain.']),
  R('tacos-haricots', 'diner', 'Tacos aux haricots noirs et avocat', 20, ['galettes de maïs ou de blé', 'haricots noirs', 'maïs', 'avocat', 'fromage râpé'],
    ['Réchauffe les haricots et le maïs avec un peu de cumin.', 'Garnis les galettes.', 'Ajoute l\'avocat et le fromage.']),

  R('mousse-chocolat', 'dessert', 'Mousse au chocolat', 20, ['200 g de chocolat noir', '6 œufs', 'une pincée de sel'],
    ['Fais fondre le chocolat et mélange-le aux jaunes.', 'Monte les blancs en neige avec le sel et incorpore-les doucement.', 'Laisse prendre 3 heures au frais.']),
  R('crumble', 'dessert', 'Crumble pommes-cannelle', 45, ['4 pommes', 'cannelle', '100 g de farine', '70 g de beurre', '70 g de sucre'],
    ['Coupe les pommes et mets-les dans un plat avec la cannelle.', 'Du bout des doigts, mélange farine, beurre et sucre en miettes.', 'Recouvre et cuis 30 minutes à 180 °C.']),
  R('yaourt-miel-noix', 'dessert', 'Yaourt grec, miel et noix', 2, ['yaourt grec', 'miel', 'noix'],
    ['Mets le yaourt dans une coupe.', 'Ajoute le miel et les noix.']),
  R('crepes', 'dessert', 'Crêpes sucrées', 25, ['250 g de farine', '3 œufs', '50 cl de lait', 'beurre fondu', 'sucre, confiture ou chocolat'],
    ['Mélange la farine, les œufs et le lait, ajoute le beurre fondu.', 'Laisse reposer 15 minutes si tu peux.', 'Fais cuire les crêpes à la poêle, puis garnis-les.'], 'Se mangent aussi tièdes le lendemain.'),
];

export const recipesFor = (c: CategoryId): Recipe[] => RECIPES.filter(r => r.category === c);
