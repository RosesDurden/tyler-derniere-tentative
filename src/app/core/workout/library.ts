import { WorkoutSet } from '../types';

export interface ExerciseCard { id: string; name: string; muscles: string; cues: string[]; mistake: string }

/** Fiches de technique : gestes et sécurité seulement, jamais un mot sur l'apparence. */
export const EXERCISES: readonly ExerciseCard[] = [
  { id: 'squat-goblet', name: 'Squat goblet', muscles: 'Cuisses, fessiers',
    cues: ["Tiens un haltère contre la poitrine, coudes vers le bas.", "Pieds à la largeur des épaules, pointes légèrement ouvertes.", "Descends en poussant les genoux dans l'axe des pieds, dos droit, regard devant.", "Remonte en poussant dans les talons."],
    mistake: "Les genoux qui rentrent vers l'intérieur : pense à les pousser vers l'extérieur." },
  { id: 'fentes', name: 'Fentes', muscles: 'Cuisses, fessiers',
    cues: ["Fais un grand pas en avant, pieds à la largeur des hanches.", "Descends à la verticale, le genou avant au-dessus du pied.", "Garde le buste droit.", "Remonte en poussant dans le pied avant."],
    mistake: "Un pas trop court : le talon décolle et le genou avance trop." },
  { id: 'souleve-roumain', name: 'Soulevé de terre roumain', muscles: 'Arrière des cuisses, fessiers, bas du dos',
    cues: ["Jambes presque tendues, genoux légèrement souples.", "Pousse les fesses vers l'arrière en gardant le dos plat.", "Les haltères glissent près des jambes.", "Remonte en serrant les fessiers."],
    mistake: "Arrondir le dos ou prendre une charge trop lourde : choisis plus léger, dos plat avant tout." },
  { id: 'hip-thrust', name: 'Hip thrust', muscles: 'Fessiers',
    cues: ["Haut du dos appuyé sur un banc, pieds à plat au sol.", "Pousse les hanches vers le haut jusqu'à l'alignement épaules, hanches, genoux.", "Serre les fessiers en haut, menton légèrement rentré.", "Redescends sans à-coup."],
    mistake: "Cambrer le bas du dos en haut du mouvement : arrête-toi à l'alignement." },
  { id: 'pompes', name: 'Pompes (sur les genoux ou mains surélevées)', muscles: 'Pectoraux, épaules, triceps',
    cues: ["Mains un peu plus larges que les épaules, doigts vers l'avant.", "Du buste aux genoux (ou aux pieds), reste aligné.", "Descends la poitrine vers le sol, coudes à environ 45 degrés du buste.", "Pousse sans verrouiller les coudes."],
    mistake: "Le bassin qui s'affaisse : serre les abdominaux et les fessiers." },
  { id: 'developpe-couche', name: 'Développé couché aux haltères', muscles: 'Pectoraux, épaules, triceps',
    cues: ["Allongé, pieds au sol, omoplates serrées vers le banc.", "Descends les haltères avec contrôle, à hauteur de la poitrine.", "Pousse vers le haut, sans cogner les haltères.", "Respire : inspire en descendant, souffle en poussant."],
    mistake: "Les coudes écartés à angle droit : rapproche-les un peu du buste." },
  { id: 'developpe-epaules', name: 'Développé épaules aux haltères', muscles: 'Épaules, triceps',
    cues: ["Assis dos appuyé (ou debout), abdominaux serrés.", "Haltères à hauteur des oreilles, coudes un peu devant.", "Pousse au-dessus de la tête sans cambrer.", "Redescends lentement."],
    mistake: "Cambrer le bas du dos : choisis plus léger ou assieds-toi dos appuyé." },
  { id: 'rowing-haltere', name: 'Rowing haltère à un bras', muscles: 'Dos, biceps',
    cues: ["Une main et un genou sur un banc, dos plat.", "Tire le coude vers la hanche, pas vers l'épaule.", "Serre l'omoplate en haut une seconde.", "Redescends avec contrôle."],
    mistake: "Tourner le buste ou prendre de l'élan : bouge seulement le bras." },
  { id: 'tirage-vertical', name: 'Tirage vertical (machine) ou tractions assistées', muscles: 'Dos, biceps',
    cues: ["Prise un peu plus large que les épaules.", "Sors la poitrine et tire les coudes vers les côtés.", "Ne te penche pas en arrière.", "Remonte la barre lentement."],
    mistake: "Tirer avec les bras et se balancer : pense à descendre les coudes." },
  { id: 'planche', name: 'Planche (gainage)', muscles: 'Abdominaux, tronc',
    cues: ["Avant-bras au sol, coudes sous les épaules.", "Reste aligné des épaules aux chevilles.", "Serre les fessiers et les abdominaux.", "Respire normalement, vise 20 à 40 secondes."],
    mistake: "Le bassin trop haut ou qui tombe : arrête-toi dès que l'alignement se perd." },
  { id: 'curl-biceps', name: 'Curl biceps', muscles: 'Biceps',
    cues: ["Debout, coudes le long du buste.", "Monte les haltères sans balancer le dos.", "Serre en haut, redescends en trois secondes.", "Garde les poignets droits."],
    mistake: "L'élan du dos : si tu balances, la charge est trop lourde." },
];

export const findExercise = (id: string): ExerciseCard | null => EXERCISES.find(e => e.id === id) ?? null;

export interface ProgramSession { id: string; name: string; exercises: { id: string; target: string }[] }

/** Deux séances à alterner si ça te va : aucun jour imposé. */
export const PROGRAMS: readonly ProgramSession[] = [
  { id: 'a', name: 'Séance A : jambes et poussée', exercises: [
    { id: 'squat-goblet', target: '3 × 8 à 12' }, { id: 'developpe-couche', target: '3 × 8 à 12' },
    { id: 'rowing-haltere', target: '3 × 8 à 12' }, { id: 'planche', target: '3 × 20 à 40 s' } ] },
  { id: 'b', name: 'Séance B : fessiers et tirage', exercises: [
    { id: 'souleve-roumain', target: '3 × 8 à 12' }, { id: 'developpe-epaules', target: '3 × 8 à 12' },
    { id: 'tirage-vertical', target: '3 × 8 à 12' }, { id: 'hip-thrust', target: '3 × 8 à 12' } ] },
];

/** Une idée pour aujourd'hui, seulement quand la personne la demande. Toujours une porte de sortie. */
export function suggestNext(last: WorkoutSet[]): string | null {
  if (last.length === 0) return null;
  const exit = ' Faire pareil, c\'est très bien aussi.';
  if (last.every(s => s.weightKg === null)) return 'Tu peux viser une répétition de plus sur une série si tu le sens.' + exit;
  if (Math.min(...last.map(s => s.reps)) >= 12) {
    return 'Tu peux essayer un peu plus lourd (par exemple +2,5 kg), en repartant vers 8 répétitions. Garder la même charge, c\'est très bien aussi.';
  }
  return 'Tu peux garder la même charge et viser une répétition de plus sur une série si tu le sens.' + exit;
}
