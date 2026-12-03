export interface Piece { name: string }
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

const P = (...names: string[]): Piece[] => names.map(name => ({ name }));

/** Idées de pièces selon l'occasion et l'ambiance : jamais selon le corps, jamais de mesures. Le confort décide. */
const OUTFITS: Record<`${OccId}/${AmbId}`, Outfit> = {
  'quotidien/sobre': { title: 'Simple et calme', note: 'Des couleurs unies qui vont ensemble sans effort.', pieces: P('t-shirt coton uni', 'pantalon droit gris', 'sweat léger bleu marine', 'baskets blanches') },
  'quotidien/decontracte': { title: 'Doux et facile', note: 'Des matières souples, choisies pour être bien dedans.', pieces: P('sweat col rond', 'jogging coton', 'chaussettes douces', 'baskets confortables') },
  'quotidien/soigne': { title: 'Net sans effort', note: 'Une pièce un peu plus habillée que d\'habitude.', pieces: P('chemise oxford bleue', 'chino beige', 'ceinture en cuir', 'derbies cuir') },
  'travail/sobre': { title: 'Discret et fiable', note: 'Des teintes neutres, faciles à répéter.', pieces: P('chemise blanche', 'pantalon gris anthracite', 'pull fin col rond', 'mocassins noirs') },
  'travail/decontracte': { title: 'Sérieux, mais à l\'aise', note: 'Une tenue qu\'on oublie en la portant.', pieces: P('polo piqué', 'chino bleu marine', 'veste légère', 'baskets cuir blanches') },
  'travail/soigne': { title: 'Classique du matin', note: 'Des pièces classiques, assorties par tons.', pieces: P('chemise bleu ciel', 'pantalon de costume gris', 'blazer bleu marine', 'chaussures cuir marron', 'montre simple') },
  'sortie/sobre': { title: 'Tout en noir tranquille', note: 'Une base sombre, un seul détail clair.', pieces: P('t-shirt noir uni', 'jean noir droit', 'veste noire légère', 'bottines noires') },
  'sortie/decontracte': { title: 'Sortie sans pression', note: 'Une couche en plus, au cas où le soir se rafraîchit.', pieces: P('t-shirt blanc', 'jean brut droit', 'surchemise', 'baskets cuir') },
  'sortie/soigne': { title: 'Soirée élégante', note: 'Peu de pièces, bien choisies.', pieces: P('chemise noire', 'pantalon noir droit', 'veste de costume sombre', 'chaussures cuir noires') },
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
