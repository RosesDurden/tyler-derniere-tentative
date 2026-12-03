import { VoiceId } from './types';

/** Phrases originales, dans le style de chaque voix (jamais des extraits de film). Rien sur le corps, la nourriture, la performance. */
export const QUOTES: Record<VoiceId, readonly string[]> = {
  doux: [
    "Tu as le droit d'aller doucement.",
    "Ce soir, rien n'est à accomplir.",
    "Une main sur le cœur, une respiration lente. C'est déjà beaucoup.",
    "Tu peux te traiter comme tu traiterais quelqu'un que tu aimes.",
    "Chaque petit pas compte, même ceux qu'on ne voit pas.",
    "La perfection n'a jamais été demandée.",
    "Ce qui est difficile ce soir ne dit pas qui tu es.",
    "Respire. S'asseoir, boire un peu d'eau, c'est déjà prendre soin.",
  ],
  batman: [
    "Une chose à la fois. Celle qui est devant toi.",
    "La nuit finit toujours par laisser place au matin.",
    "On tombe, on respire, on se relève sans se presser.",
    "Un petit geste suffit pour commencer.",
    "Ce soir n'est qu'une soirée. Elle passera.",
    "Rien à prouver dans le noir. Juste rester là.",
    "Respire. Pose les épaules. Le reste attendra.",
    "Chaque nuit traversée compte, même en silence.",
  ],
  tyler: [
    "Le monde crie ses injonctions. Tu peux simplement ne pas répondre.",
    "Personne n'a le mode d'emploi. Les gens font semblant avec aplomb.",
    "Tu n'es ni ton image, ni tes possessions, ni tes soirées difficiles.",
    "Les apparences, c'est du décor. Toi, tu es la personne derrière.",
    "Rien ne t'oblige à jouer la comédie ce soir.",
    "Laisse le bruit s'agiter. Toi, garde ton calme.",
    "Ce que tu possèdes ne dit rien de ce que tu vaux. Ce que tu es, si.",
    "Un peu d'ironie envers le monde, beaucoup de douceur envers toi.",
  ],
  bateman: [
    "Un rituel simple : un verre d'eau, trois respirations, une fenêtre ouverte.",
    "Fais une liste courte. Une seule ligne suffit.",
    "L'élégance, c'est le calme. Le reste n'est que décor.",
    "Un soir bien rangé commence par un geste net : éteindre un écran.",
    "Rien d'urgent. Tout peut attendre demain, y compris ce soir.",
    "Une belle soirée se prépare : lumière douce, musique basse, esprit tranquille.",
    "Un détail soigné suffit à changer l'atmosphère d'une pièce.",
    "Sois courtois avec toi-même. C'est la meilleure des manières.",
  ],
};

export function pickQuote(voice: VoiceId, today: string, offset: number): string {
  const list = QUOTES[voice] ?? QUOTES.doux;
  let h = 0;
  for (const c of today) h = (h * 31 + c.charCodeAt(0)) % 100000;
  return list[(h + offset) % list.length];
}
