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
