export interface Piece { name: string; model: string }
export interface Outfit { title: string; note: string; pieces: Piece[] }

export const OCCASIONS = [
  { id: 'quotidien', label: 'Au quotidien' },
  { id: 'travail', label: 'Travail' },
  { id: 'sortie', label: 'Sortie' },
] as const;
export const AMBIANCES = [
  { id: 'sobre', label: 'Sobre' },
  { id: 'decontracte', label: 'Décontracté' },
  { id: 'soigne', label: 'Soigné' },
] as const;
type OccId = typeof OCCASIONS[number]['id'];
type AmbId = typeof AMBIANCES[number]['id'];

const P = (...items: [string, string][]): Piece[] => items.map(([name, model]) => ({ name, model }));

/** Idées de pièces selon l'occasion et l'ambiance : jamais selon le corps, jamais de mesures. Le confort décide. */
const OUTFITS: Record<`${OccId}/${AmbId}`, Outfit> = {
  'quotidien/sobre': { title: 'Simple et calme', note: 'Des couleurs unies qui vont ensemble sans effort.', pieces: P(['t-shirt coton uni', 'Uniqlo U Crew Neck T-shirt'], ['pantalon droit gris', 'Dickies 874 Original gris'], ['sweat bleu marine', 'Champion Reverse Weave Crewneck bleu marine'], ['baskets blanches', 'Adidas Stan Smith blanc']) },
  'quotidien/decontracte': { title: 'Doux et facile', note: 'Des matières souples, choisies pour être bien dedans.', pieces: P(['sweat col rond', 'Carhartt WIP Chase Sweat'], ['jogging coton', 'Nike Club Fleece Jogger'], ['chaussettes douces', 'Nike Everyday Cushioned chaussettes'], ['baskets confortables', 'New Balance 574']) },
  'quotidien/soigne': { title: 'Net sans effort', note: 'Une pièce un peu plus habillée que d\'habitude.', pieces: P(['chemise oxford', 'Gant Oxford chemise'], ['chino beige', 'Levi\'s XX Chino beige'], ['derbies cuir', 'Dr. Martens 1461 noir'], ['montre simple', 'Timex Weekender']) },
  'travail/sobre': { title: 'Discret et fiable', note: 'Des teintes neutres, faciles à répéter.', pieces: P(['chemise blanche', 'Ralph Lauren Oxford chemise blanche'], ['pantalon gris anthracite', 'Levi\'s XX Chino gris'], ['pull fin col rond', 'Uniqlo Extra Fine Merino Crew Neck'], ['mocassins noirs', 'G.H. Bass Weejuns Larson noir']) },
  'travail/decontracte': { title: 'Sérieux, mais à l\'aise', note: 'Une tenue qu\'on oublie en la portant.', pieces: P(['polo piqué', 'Lacoste L.12.12 polo'], ['chino bleu marine', 'Dockers Alpha Original Khaki bleu marine'], ['veste légère', 'Baracuta G9 Harrington'], ['baskets cuir blanches', 'Veja V-10 blanc']) },
  'travail/soigne': { title: 'Classique du matin', note: 'Des pièces classiques, assorties par tons.', pieces: P(['chemise bleu ciel', 'Brooks Brothers Regent Oxford bleu'], ['pantalon de costume gris', 'Suitsupply Lazio pantalon gris'], ['blazer bleu marine', 'Suitsupply Havana blazer bleu marine'], ['chaussures cuir', 'Church\'s Consul marron'], ['montre simple', 'Timex Marlin']) },
  'sortie/sobre': { title: 'Tout en noir tranquille', note: 'Une base sombre, un seul détail clair.', pieces: P(['t-shirt noir uni', 'Uniqlo U Crew Neck T-shirt noir'], ['jean noir droit', 'Levi\'s 501 Original noir'], ['veste noire légère', 'Baracuta G9 Harrington noir'], ['bottines noires', 'Dr. Martens 1460 noir']) },
  'sortie/decontracte': { title: 'Sortie sans pression', note: 'Une couche en plus, au cas où le soir se rafraîchit.', pieces: P(['t-shirt à poche', 'Carhartt WIP Pocket T-shirt'], ['jean brut droit', 'Levi\'s 501 Original brut'], ['surchemise', 'Levi\'s Barstow Western shirt'], ['baskets en toile', 'Converse Chuck 70 noir']) },
  'sortie/soigne': { title: 'Soirée élégante', note: 'Peu de pièces, bien choisies.', pieces: P(['chemise noire', 'COS chemise noire'], ['pantalon noir droit', 'Suitsupply Lazio pantalon noir'], ['veste de costume sombre', 'Suitsupply Havana veste sombre'], ['chaussures cuir noires', 'Church\'s Consul noir']) },
};

export function outfitFor(occasion: OccId, ambiance: AmbId): Outfit {
  return OUTFITS[`${occasion}/${ambiance}`] ?? OUTFITS['quotidien/sobre'];
}

/** Liens de recherche (pas de produit imposé) : la personne compare et choisit elle-même. */
export function shopLinks(query: string): { label: string; url: string }[] {
  const q = encodeURIComponent(query);
  return [
    { label: 'Google Shopping', url: `https://www.google.com/search?tbm=shop&q=${q}` },
    { label: 'Vinted (occasion)', url: `https://www.vinted.fr/catalog?search_text=${q}` },
  ];
}

export type Kind = 'top' | 'bottom' | 'jacket' | 'shoes' | 'watch' | 'sock';
const COLORS: [RegExp, string][] = [
  [/bleu marine/, '#1f2d4d'], [/bleu ciel/, '#9cc3e6'], [/anthracite/, '#3d4046'], [/noir|sombre/, '#1b1b1f'],
  [/blanc/, '#f4f4f2'], [/beige/, '#cdb899'], [/marron/, '#6b4a2f'], [/brut/, '#2d3a55'], [/cuir/, '#4a3426'], [/gris/, '#8a8f98'], [/bleu/, '#4a6fa5'],
];
const DEFAULT_COLOR: Record<Kind, string> = { top: '#cfd6ee', bottom: '#5b6478', jacket: '#2c3550', shoes: '#eeeeee', watch: '#b8c0d4', sock: '#f4f4f2' };

/** Dessin à plat : type de vêtement et couleur déduits du nom (formes simples, jamais un corps). */
export function look(name: string): { kind: Kind; color: string } {
  const n = name.toLowerCase();
  const kind: Kind = /montre/.test(n) ? 'watch' : /chaussettes/.test(n) ? 'sock'
    : /baskets|derbies|mocassins|bottines|chaussures/.test(n) ? 'shoes'
    : /veste|blazer/.test(n) ? 'jacket'
    : /pantalon|jean|chino|jogging/.test(n) ? 'bottom' : 'top';
  const color = COLORS.find(([re]) => re.test(n))?.[1] ?? DEFAULT_COLOR[kind];
  return { kind, color };
}

/** Sites de mode pour hommes (pages d'accueil seulement : pas de lien profond qui casserait). */
export const SITES: readonly { name: string; url: string; about: string }[] = [
  { name: 'Ralph Lauren', url: 'https://www.ralphlauren.fr/', about: 'Classiques américains : polos, oxford, mailles.' },
  { name: 'Jack & Jones', url: 'https://www.jackjones.com/fr/fr/', about: 'Mode masculine actuelle, jeans et basiques.' },
  { name: 'Tommy Hilfiger', url: 'https://fr.tommy.com/', about: 'Style preppy, marine et blanc.' },
  { name: 'Lacoste', url: 'https://www.lacoste.com/fr/', about: 'Polos, sweats et baskets sportswear chic.' },
  { name: 'Hugo Boss', url: 'https://www.hugoboss.com/fr/', about: 'Costumes et tenues soignées.' },
  { name: 'The Kooples', url: 'https://www.thekooples.com/fr/', about: 'Style rock chic, vestes et chemises.' },
  { name: 'Sandro', url: 'https://fr.sandro-paris.com/', about: 'Mode parisienne, coupes actuelles.' },
  { name: 'Sézane', url: 'https://www.sezane.com/fr/', about: 'Mode française aux pièces intemporelles (gamme homme plus restreinte : à vérifier).' },
  { name: 'Gant', url: 'https://www.gant.fr/', about: 'Oxford, mailles et esprit campus.' },
  { name: 'Carhartt WIP', url: 'https://www.carhartt-wip.com/fr/', about: 'Streetwear : sweats, vestes, pantalons robustes.' },
  { name: 'Zalando', url: 'https://www.zalando.fr/', about: 'Très grand choix de marques, retours simples.' },
  { name: 'ASOS', url: 'https://www.asos.com/fr/', about: 'Tendances actuelles, large gamme de styles.' },
  { name: 'Uniqlo', url: 'https://www.uniqlo.com/fr/fr/', about: 'Basiques bien faits, couleurs unies.' },
  { name: 'Zara', url: 'https://www.zara.com/fr/', about: 'Looks du moment, coupes actuelles.' },
  { name: 'Jules', url: 'https://www.jules.com/', about: 'Mode masculine accessible, du quotidien au travail.' },
  { name: 'Celio', url: 'https://www.celio.com/', about: 'Basiques et pièces tendance à prix doux.' },
  { name: 'Vinted', url: 'https://www.vinted.fr/', about: "Vêtements d'occasion, bonnes affaires." },
  { name: 'Bonne Gueule', url: 'https://www.bonnegueule.fr/', about: 'Magazine de style masculin : idées et conseils.' },
];
