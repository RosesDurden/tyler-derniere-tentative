import 'fake-indexeddb/auto';
import { openAppDb, AppDb } from './db';
import { ChatMessage, Meal } from './types';

let n = 0;
let db: AppDb;
beforeEach(async () => { db = await openAppDb('test-db-' + n++); });

const msg = (id: string, sessionId: string, at: string, role: 'user' | 'coach' = 'user'): ChatMessage =>
  ({ id, sessionId, role, text: id, createdAt: at });
const meal = (id: string, dayKey: string): Meal =>
  ({ id, dayKey, createdAt: dayKey + 'T20:00:00.000Z', text: id, kcalMin: 100, kcalMax: 200 });

describe('AppDb', () => {
  it('réglages par défaut puis fusionnés', async () => {
    expect(await db.getSettings()).toEqual({ apiKey: null, reminderTime: null, voice: 'batman' });
    await db.saveSettings({ apiKey: 'sk-1' });
    const s = await db.saveSettings({ voice: 'tyler' });
    expect(s).toEqual({ apiKey: 'sk-1', reminderTime: null, voice: 'tyler' });
    expect(await db.getSettings()).toEqual(s);
  });
  it("messages d'une session dans l'ordre, feedback enregistré", async () => {
    await db.addMessage(msg('b', 's1', '2026-12-01T20:00:02.000Z', 'coach'));
    await db.addMessage(msg('a', 's1', '2026-12-01T20:00:01.000Z'));
    await db.addMessage(msg('x', 's2', '2026-12-01T20:00:00.000Z'));
    await db.setFeedback('b', 'helped');
    const list = await db.listSessionMessages('s1');
    expect(list.map(m => m.id)).toEqual(['a', 'b']);
    expect(list[1].feedback).toBe('helped');
  });
  it('listMeals inclut les deux bornes', async () => {
    for (const d of ['2026-11-29', '2026-11-30', '2026-12-02', '2026-12-03']) await db.addMeal(meal('m' + d, d));
    const r = await db.listMeals('2026-11-30', '2026-12-02');
    expect(r.map(m => m.dayKey)).toEqual(['2026-11-30', '2026-12-02']);
  });
  it('updateMeal et deleteMeal', async () => {
    await db.addMeal(meal('m1', '2026-12-01'));
    await db.updateMeal({ ...meal('m1', '2026-12-01'), kcalMin: 5, kcalMax: 6 });
    expect((await db.listMeals('2026-12-01', '2026-12-01'))[0].kcalMin).toBe(5);
    await db.deleteMeal('m1');
    expect(await db.listMeals('2026-12-01', '2026-12-01')).toEqual([]);
  });
  it('mémoire : saveMemory("x") puis getMemory() ; saveMemory("") donne null', async () => {
    expect(await db.getMemory()).toBeNull();
    const now = new Date(2026, 11, 1, 22, 0);
    await db.saveMemory('x', now);
    expect(await db.getMemory()).toEqual({ summary: 'x', updatedAt: now.toISOString() });
    await db.saveMemory('', now);
    expect(await db.getMemory()).toBeNull();
  });
  it('exportAll ne contient jamais apiKey', async () => {
    await db.saveSettings({ apiKey: 'sk-secret', reminderTime: '21:30' });
    const b = await db.exportAll();
    expect(JSON.stringify(b)).not.toContain('sk-secret');
    expect(b.version).toBe(1);
    expect(b.reminderTime).toBe('21:30');
  });
  it('importAll remplace messages et repas mais conserve la clé locale', async () => {
    await db.saveSettings({ apiKey: 'sk-keep' });
    await db.addMeal(meal('old', '2026-12-01'));
    await db.addMessage(msg('old', 's1', '2026-12-01T20:00:00.000Z'));
    const backup = {
      version: 1 as const, exportedAt: 'x', reminderTime: '22:00', voice: 'doux' as const,
      messages: [msg('new', 's9', '2026-12-02T20:00:00.000Z')], meals: [meal('new', '2026-12-02')],
      memory: { summary: 'm', updatedAt: 'u' },
    };
    await db.importAll(backup);
    expect((await db.listMeals('2026-12-01', '2026-12-03')).map(m => m.id)).toEqual(['new']);
    expect(await db.listSessionMessages('s1')).toEqual([]);
    expect((await db.listSessionMessages('s9')).length).toBe(1);
    expect(await db.getSettings()).toEqual({ apiKey: 'sk-keep', reminderTime: '22:00', voice: 'doux' });
    expect((await db.getMemory())!.summary).toBe('m');
  });
  describe('sauvegarde invalide : rien n\'est effacé', () => {
    const good = () => ({
      version: 1 as const, exportedAt: 'x', reminderTime: '22:00', voice: 'doux' as const,
      messages: [msg('new', 's9', '2026-12-02T20:00:00.000Z')], meals: [meal('new', '2026-12-02')], memory: null,
    });
    const bad: [string, (b: any) => void][] = [
      ['messages absent', b => { delete b.messages; }],
      ['repas sans id', b => { delete b.meals[0].id; }],
      ['rôle de message inconnu', b => { b.messages[0].role = 'robot'; }],
      ['kcal négatif', b => { b.meals[0].kcalMin = -5; }],
      ['voix inconnue', b => { b.voice = 'joker'; }],
      ['heure de rappel invalide', b => { b.reminderTime = '25:99'; }],
      ['mémoire mal formée', b => { b.memory = { summary: 3 }; }],
    ];
    it.each(bad)('%s', async (_name, breakIt) => {
      await db.addMeal(meal('old', '2026-12-01'));
      await db.addMessage(msg('old', 's1', '2026-12-01T20:00:00.000Z'));
      await db.saveMemory('garde-moi', new Date(2026, 11, 1));
      const b = good(); breakIt(b);
      await expect(db.importAll(b as any)).rejects.toThrow();
      expect((await db.listMeals('2026-12-01', '2026-12-01')).map(m => m.id)).toEqual(['old']);
      expect((await db.listSessionMessages('s1')).length).toBe(1);
      expect((await db.getMemory())!.summary).toBe('garde-moi');
    });
    it('une sauvegarde exportée est toujours acceptée', async () => {
      await db.addMeal(meal('m1', '2026-12-01'));
      await db.saveSettings({ reminderTime: '21:30' });
      await db.importAll(await db.exportAll());
      expect((await db.listMeals('2026-12-01', '2026-12-01')).length).toBe(1);
    });
  });
  it('une voix inconnue en base revient à la voix par défaut', async () => {
    await db.saveSettings({ voice: 'joker' as any });
    expect((await db.getSettings()).voice).toBe('batman');
  });
  it('importAll rejette une version inconnue', async () => {
    await expect(db.importAll({ version: 99 } as any)).rejects.toThrow('backup-version');
  });
});
