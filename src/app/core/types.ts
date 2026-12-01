export type ID = string;
export const VOICE_IDS = ['doux', 'batman', 'tyler', 'bateman'] as const;
export type VoiceId = typeof VOICE_IDS[number];
export interface Settings { apiKey: string | null; reminderTime: string | null /* "HH:MM" */; voice: VoiceId }
export interface ChatMessage { id: ID; sessionId: ID; role: 'user' | 'coach'; text: string; createdAt: string /* ISO */; feedback?: 'helped' | 'annoyed' }
export interface Meal { id: ID; dayKey: string; createdAt: string; text: string; kcalMin: number | null; kcalMax: number | null }
export interface MemoryNote { summary: string; updatedAt: string }
/** Sauvegarde exportable : jamais la clé d'accès. */
export interface Backup { version: 1; exportedAt: string; reminderTime: string | null; voice: VoiceId; messages: ChatMessage[]; meals: Meal[]; memory: MemoryNote | null }
