import { mergeBackups } from './merge';
import { Backup, Meal } from '../types';

const meal = (id: string, extra: Partial<Meal> = {}): Meal => ({ id, dayKey: '2026-12-01', createdAt: `2026-12-01T12:0${id.length}:00.000Z`, text: id, kcalMin: null, kcalMax: null, ...extra });
const bk = (over: Partial<Backup> = {}): Backup => ({ version: 1, exportedAt: 'x', reminderTime: null, voice: 'batman', messages: [], meals: [], memory: null, ...over });
const now = new Date(2026, 11, 2, 10, 0);

describe('mergeBackups', () => {
  it("réunit les éléments des deux appareils sans doublon", () => {
    const m = mergeBackups(bk({ meals: [meal('a'), meal('b')] }), bk({ meals: [meal('b'), meal('c')] }), now);
    expect(m.meals.map(x => x.id).sort()).toEqual(['a', 'b', 'c']);
  });
  it("un repas supprimé ici (ou là) ne revient pas", () => {
    const m = mergeBackups(bk({ meals: [meal('a')], deleted: ['b'] }), bk({ meals: [meal('b'), meal('c')], deleted: ['a'] }), now);
    expect(m.meals.map(x => x.id)).toEqual(['c']);
    expect(m.deleted!.sort()).toEqual(['a', 'b']);
  });
  it("repas des deux côtés : cet appareil l'emporte, mais reçoit les chiffres, l'humeur, le contexte qui lui manquent", () => {
    const l = meal('a', { text: 'ici' });
    const r = meal('a', { text: 'là', kcalMin: 300, kcalMax: 400, mood: 'Joie', context: 'amis' });
    const [x] = mergeBackups(bk({ meals: [l] }), bk({ meals: [r] }), now).meals;
    expect(x).toMatchObject({ text: 'ici', kcalMin: 300, kcalMax: 400, mood: 'Joie', context: 'amis' });
    const [y] = mergeBackups(bk({ meals: [meal('a', { kcalMin: 100, kcalMax: 200 })] }), bk({ meals: [r] }), now).meals;
    expect(y).toMatchObject({ kcalMin: 100, kcalMax: 200 });
  });
  it("réglages de cet appareil gardés ; favoris réunis ; observation distante reprise si absente ici ; mémoire la plus récente", () => {
    const m = mergeBackups(
      bk({ voice: 'tyler', reminderTime: '21:00', favorites: ['r1'], memory: { summary: 'vieux', updatedAt: '2026-01-01' } }),
      bk({ voice: 'doux', reminderTime: '19:00', favorites: ['r1', 'r2'], observationStart: '2026-12-01', observationEnd: null, memory: { summary: 'neuf', updatedAt: '2026-02-01' } }),
      now);
    expect(m).toMatchObject({ voice: 'tyler', reminderTime: '21:00', favorites: ['r1', 'r2'], observationStart: '2026-12-01' });
    expect(m.memory!.summary).toBe('neuf');
  });

  it("les points d'humeur des deux appareils sont réunis", () => {
    const c = (id: string) => ({ id, dayKey: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', mood: 'Joie' as const });
    expect(mergeBackups(bk({ checkins: [c('a')] }), bk({ checkins: [c('a'), c('b')] }), now).checkins!.map(x => x.id).sort()).toEqual(['a', 'b']);
  });
});
