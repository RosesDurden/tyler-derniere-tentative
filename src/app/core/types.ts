export type ID = string;
export const VOICE_IDS = ['doux', 'batman', 'tyler', 'bateman'] as const;
export type VoiceId = typeof VOICE_IDS[number];
export interface Settings { apiKey: string | null; reminderTime: string | null /* "HH:MM" */; voice: VoiceId; showXp: boolean; imageKey: string | null; favorites: string[]; observationStart: string | null; observationEnd: string | null; syncToken?: string | null; syncGistId?: string | null; syncLastPush?: string | null; syncPass?: string | null; syncAuto?: boolean; syncLastAuto?: string | null; syncDeleted?: string[]; targets?: Targets }
export interface ChatMessage { id: ID; sessionId: ID; role: 'user' | 'coach'; text: string; createdAt: string /* ISO */; feedback?: 'helped' | 'annoyed' }
export const MOODS = ['Ça va', 'Fatigue', 'Tension', 'Tristesse', 'Ennui', 'Joie'] as const;
export type Mood = typeof MOODS[number];
/** Estimation en grammes ; jamais une mesure. */
export interface Macros { protein: number; carbs: number; fat: number }
export interface Range { min: number; max: number }
/** Fourchettes de repères par jour (kcal et grammes), modifiables ; des repères, pas des règles. */
export interface Targets { kcal: Range; carbs: Range; protein: Range; fat: Range }
export interface Meal { id: ID; dayKey: string; createdAt: string; text: string; kcalMin: number | null; kcalMax: number | null; recipeId?: string; mood?: Mood; context?: string; eatenAt?: string; macros?: Macros; late?: boolean /* ajouté ou déplacé après coup : l'heure n'est pas celle du repas */ }
/** Une série de musculation : charge facultative en kg. */
export interface WorkoutSet { id: ID; dayKey: string; createdAt: string; exercise: string; reps: number; weightKg: number | null }
/** Une chose qui s'est bien passée, notée par la personne. */
export interface Win { id: ID; dayKey: string; createdAt: string; text: string }
/** Un gain d'XP : le journal ne contient que des gains, il ne baisse jamais. */
export interface XpEvent { id: ID; dayKey: string; createdAt: string; kind: 'set' | 'session' | 'win' | 'meal'; points: number }
/** Un point d'humeur en un tap, hors repas. */
export interface CheckIn { id: ID; dayKey: string; createdAt: string; mood: Mood }
export interface MemoryNote { summary: string; updatedAt: string }
/** Sauvegarde exportable : jamais la clé d'accès. */
export interface Backup { version: 1; exportedAt: string; reminderTime: string | null; voice: VoiceId; messages: ChatMessage[]; meals: Meal[]; memory: MemoryNote | null; sets?: WorkoutSet[]; wins?: Win[]; xp?: XpEvent[]; favorites?: string[]; observationStart?: string | null; observationEnd?: string | null; deleted?: string[]; checkins?: CheckIn[]; targets?: Targets }
