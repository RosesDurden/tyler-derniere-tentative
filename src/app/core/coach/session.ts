import { Deps } from '../deps';
import { AiError, MODEL_COACH } from '../ai/client';
import { ChatMessage, ID, VoiceId } from '../types';
import { buildCoachSystem, CRISIS_FALLBACK_MESSAGE, detectCrisis, isEchoSafe, FALLBACK_COACH_MESSAGES } from './guardrails';

export const SILENT_USER_TEXT = "(Je n'ai pas de mots pour l'instant, mais j'ai besoin de compagnie.)";
export const HISTORY_WINDOW = 20;

export interface CoachReply { message: ChatMessage; usedFallback: boolean; showCrisisCard: boolean }

export async function sendToCoach(deps: Deps, sessionId: ID, userText: string, opts?: { voice?: VoiceId }): Promise<CoachReply> {
  const showCrisisCard = detectCrisis(userText);
  let last = 0;
  // Toujours strictement croissant : deux messages ne se classent jamais à égalité.
  const createdAt = () => { last = Math.max(deps.now().getTime(), last + 1); return new Date(last).toISOString(); };
  let history: ChatMessage[] = [];
  let text: string;
  let usedFallback = false;
  try {
    await deps.db.addMessage({ id: deps.newId(), sessionId, role: 'user', text: userText, createdAt: createdAt() });
    history = await deps.db.listSessionMessages(sessionId);
    let window = history.slice(-HISTORY_WINDOW);
    while (window.length && window[0].role !== 'user') window = window.slice(1);

    const settings = await deps.db.getSettings();
    const memory = await deps.db.getMemory();
    // Après un mot de crise, la voix reste douce pour toute la session.
    const crisis = showCrisisCard || history.some(m => m.role === 'user' && detectCrisis(m.text));
    // Jamais de victoires dans le prompt pendant une crise ; sinon seulement celles qu'on peut renvoyer sans risque, sur une seule ligne.
    const wins = crisis ? [] : (await deps.db.listRecentWins(20)).filter(w => isEchoSafe(w.text)).slice(0, 5).map(w => w.text.replace(/\s+/g, ' '));
    text = await deps.ask({
      model: MODEL_COACH,
      system: buildCoachSystem(memory?.summary ?? null, crisis ? 'doux' : (opts?.voice ?? settings.voice), wins),
      messages: window.map(m => ({ role: m.role === 'coach' ? 'assistant' as const : 'user' as const, content: m.text })),
      maxTokens: 600,
    });
    if (!text.trim()) throw new AiError('bad-response');
  } catch {
    usedFallback = true;
    text = showCrisisCard ? CRISIS_FALLBACK_MESSAGE : FALLBACK_COACH_MESSAGES[history.length % FALLBACK_COACH_MESSAGES.length];
  }
  const message: ChatMessage = { id: deps.newId(), sessionId, role: 'coach', text, createdAt: createdAt() };
  try { await deps.db.addMessage(message); } catch { /* le message reste affiché même s'il ne peut pas être gardé */ }
  return { message, usedFallback, showCrisisCard };
}
