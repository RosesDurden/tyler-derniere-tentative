import { Deps } from '../deps';
import { MODEL_LIGHT } from '../ai/client';
import { ID } from '../types';

export const MEMORY_MAX_CHARS = 1200;

const SYSTEM =
  'Tu tiens un petit carnet de souvenirs sur une personne accompagnée le soir. ' +
  'Rédige en français un résumé compact (moins de 1000 caractères) en fusionnant l\'ancien résumé et la conversation : ' +
  'faits observés seulement (soirs difficiles, ce qui a aidé, ce qui a énervé). ' +
  'Aucun jugement, aucun poids, aucun chiffre. Réponds uniquement par le résumé.';

/** Ne lève jamais : en cas d'erreur, l'ancien résumé reste. */
export async function updateMemory(deps: Deps, sessionId: ID): Promise<void> {
  try {
    const messages = await deps.db.listSessionMessages(sessionId);
    if (!messages.some(m => m.role === 'user')) return;
    const old = await deps.db.getMemory();
    const convo = messages.map(m => {
      if (m.role === 'user') return `Personne : ${m.text}`;
      const tag = m.feedback === 'helped' ? ' [a aidé]' : m.feedback === 'annoyed' ? ' [a énervé]' : '';
      return `Coach${tag} : ${m.text}`;
    }).join('\n');
    const content = `Ancien résumé : ${old?.summary ?? '(aucun)'}\n\nConversation :\n${convo}`;
    const summary = (await deps.ask({ model: MODEL_LIGHT, system: SYSTEM, messages: [{ role: 'user', content }], maxTokens: 500 }))
      .trim().slice(0, MEMORY_MAX_CHARS);
    if (summary) await deps.db.saveMemory(summary, deps.now());
  } catch {
    /* l'ancien résumé reste */
  }
}
