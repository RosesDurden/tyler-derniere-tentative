import { Deps } from '../deps';
import { AiError, MODEL_COACH } from '../ai/client';
import { ChatMessage, ID, VoiceId } from '../types';
import { buildCoachSystem, detectCrisis, FALLBACK_COACH_MESSAGES } from './guardrails';

export const SILENT_USER_TEXT = "(Je n'ai pas de mots pour l'instant, mais j'ai besoin de compagnie.)";
export const HISTORY_WINDOW = 20;

export interface CoachReply { message: ChatMessage; usedFallback: boolean; showCrisisCard: boolean }

export async function sendToCoach(deps: Deps, sessionId: ID, userText: string, opts?: { voice?: VoiceId }): Promise<CoachReply> {
  const showCrisisCard = detectCrisis(userText);
  await deps.db.addMessage({ id: deps.newId(), sessionId, role: 'user', text: userText, createdAt: deps.now().toISOString() });
  const history = await deps.db.listSessionMessages(sessionId);
  let window = history.slice(-HISTORY_WINDOW);
  while (window.length && window[0].role !== 'user') window = window.slice(1);

  const settings = await deps.db.getSettings();
  const memory = await deps.db.getMemory();
  let text: string;
  let usedFallback = false;
  try {
    text = await deps.ask({
      model: MODEL_COACH,
      system: buildCoachSystem(memory?.summary ?? null, opts?.voice ?? settings.voice),
      messages: window.map(m => ({ role: m.role === 'coach' ? 'assistant' as const : 'user' as const, content: m.text })),
      maxTokens: 600,
    });
    if (!text.trim()) throw new AiError('bad-response');
  } catch {
    usedFallback = true;
    text = FALLBACK_COACH_MESSAGES[history.length % FALLBACK_COACH_MESSAGES.length];
  }
  const message: ChatMessage = { id: deps.newId(), sessionId, role: 'coach', text, createdAt: deps.now().toISOString() };
  await deps.db.addMessage(message);
  return { message, usedFallback, showCrisisCard };
}
