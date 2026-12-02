import { Deps } from '../deps';
import { MODEL_COACH } from '../ai/client';
import { buildCoachSystem } from '../coach/guardrails';
import { addDaysKey, dayKey } from '../dates';
import { exerciseNames } from '../workout/sets';

export const EMPTY_REVIEW = "Rien à résumer sur ces sept derniers jours, et c'est permis. Quand tu voudras, tu pourras noter une chose qui s'est bien passée.";

export interface Review { text: string; source: 'coach' | 'local' }

const REVIEW_RULES =
  "Écris un court bilan de la semaine (120 mots au plus), en français, au tutoiement. " +
  "Les forces d'abord : appuie-toi seulement sur ce qui est noté ci-dessous, rien d'autre. " +
  "Tu ne fais jamais de liste de ce qui ne va pas, tu ne signales aucun manque, tu ne donnes aucun conseil et tu ne poses pas de question. " +
  "Aucun chiffre ; ne parle ni du corps, ni du poids, ni de nourriture, ni de calories, ni de charges, ni d'objectifs.";

/** Mots et sujets interdits : si le texte de l'IA en contient un, il est écarté (zéro tolérance, faux positifs acceptés). */
const FORBIDDEN = /raté|craqu|échec|faute|mauvais|tu dois|il faut que|pas assez|trop peu|manqu|objectif|série|streak|régime|poids|kilo|calori|kcal|ventre|corps|maigr|gros|minc|déficit|\d/i;

function localReview(wins: string[], exercises: string[]): string {
  const lines = ['Ces sept derniers jours, voici ce que tu as noté :', ...wins.map(w => `• ${w}`)];
  if (exercises.length) lines.push(`Il y a eu de la musculation : ${exercises.join(', ')}.`);
  lines.push('Tout ça compte.');
  return lines.join('\n');
}

/** Bilan à la demande des 7 derniers jours. Ne contient jamais ni repas, ni calories, ni charges, ni compteur. */
export async function buildWeeklyReview(deps: Deps): Promise<Review> {
  const today = dayKey(deps.now());
  const from = addDaysKey(today, -6);
  let wins: string[] = [];
  let exercises: string[] = [];
  try {
    wins = (await deps.db.listWins(from, today)).map(w => w.text);
    exercises = exerciseNames(await deps.db.listSets(from, today));
  } catch { /* on continue avec ce qu'on a */ }
  if (wins.length === 0 && exercises.length === 0) return { text: EMPTY_REVIEW, source: 'local' };

  const local: Review = { text: localReview(wins, exercises), source: 'local' };
  try {
    const settings = await deps.db.getSettings();
    const memory = await deps.db.getMemory();
    const content = [
      'Ce que la personne a noté de bien (7 derniers jours) :',
      ...(wins.length ? wins.map(w => `- ${w}`) : ['- (rien de noté)']),
      exercises.length ? `Exercices de musculation faits : ${exercises.join(', ')}` : '',
    ].filter(Boolean).join('\n');
    const text = (await deps.ask({
      model: MODEL_COACH,
      system: `${buildCoachSystem(memory?.summary ?? null, settings.voice)}\n${REVIEW_RULES}`,
      messages: [{ role: 'user', content }],
      maxTokens: 400,
    })).trim();
    if (!text || text.length > 1200 || FORBIDDEN.test(text)) return local;
    return { text, source: 'coach' };
  } catch {
    return local;
  }
}
