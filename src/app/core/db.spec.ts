import 'fake-indexeddb/auto';
import { openAppDb, AppDb } from './db';
import { openDB } from 'idb';
import { ChatMessage, Meal, WorkoutSet, Win, XpEvent } from './types';

let n = 0;
let db: AppDb;
beforeEach(async () => { db = await openAppDb('test-db-' + n++); });

const msg = (id: string, sessionId: string, at: string, role: 'user' | 'coach' = 'user'): ChatMessage =>
  ({ id, sessionId, role, text: id, createdAt: at });
const meal = (id: string, dayKey: string): Meal =>
  ({ id, dayKey, createdAt: dayKey + 'T20:00:00.000Z', text: id, kcalMin: 100, kcalMax: 200 });

const wset = (id: string, dayKey: string, exercise = 'Squat', reps = 8, weightKg: number | null = 40): WorkoutSet =>
  ({ id, dayKey, createdAt: dayKey + 'T18:00:00.000Z', exercise, reps, weightKg });
const win = (id: string, dayKey: string, text = id): Win => ({ id, dayKey, createdAt: dayKey + 'T21:00:00.000Z', text });

const xp = (id: string, dayKey: string, points = 5, kind: XpEvent['kind'] = 'set'): XpEvent =>
  ({ id, dayKey, createdAt: dayKey + 'T18:00:00.000Z', kind, points });

describe('AppDb XP', () => {
  it('journal XP : ajout et liste par jours', async () => {
    await db.addXp(xp('a', '2026-11-30')); await db.addXp(xp('b', '2026-12-01')); await db.addXp(xp('c', '2026-12-03'));
    expect((await db.listXp('2026-12-01', '2026-12-02')).map(e => e.id)).toEqual(['b']);
  });
  it("supprimer séries et victoires ne touche jamais l'XP", async () => {
    await db.addSet(wset('s1', '2026-12-01')); await db.addXp(xp('a', '2026-12-01'));
    await db.deleteSet('s1');
    expect((await db.listXp('2026-12-01', '2026-12-01')).length).toBe(1);
  });
  it("la sauvegarde contient l'XP et la restaure", async () => {
    await db.addXp(xp('a', '2026-12-01', 25, 'session'));
    const b = await db.exportAll();
    expect(b.xp!.length).toBe(1);
    await db.importAll({ ...b, xp: [xp('z', '2026-12-02')] });
    expect((await db.listXp('0000-01-01', '9999-12-31')).map(e => e.id)).toEqual(['z']);
  });
  it("une sauvegarde sans champ XP (ancienne) garde l'XP existante : elle ne redescend jamais", async () => {
    await db.addXp(xp('a', '2026-12-01', 25, 'session'));
    await db.importAll({ version: 1, exportedAt: 'x', reminderTime: null, voice: 'doux', messages: [], meals: [], memory: null });
    expect((await db.listXp('0000-01-01', '9999-12-31')).length).toBe(1);
  });
  it.each([
    ['genre inconnu', (e: any) => { e.kind = 'bonus'; }],
    ['points négatifs', (e: any) => { e.points = -5; }],
    ['points trop grands', (e: any) => { e.points = 101; }],
    ['jour mal formé', (e: any) => { e.dayKey = '2026-1-5'; }],
  ])("sauvegarde invalide (%s) : rien n'est effacé", async (_n, breakIt) => {
    await db.addXp(xp('keep', '2026-12-01'));
    const e: any = xp('bad', '2026-12-01'); breakIt(e);
    await expect(db.importAll({ version: 1, exportedAt: 'x', reminderTime: null, voice: 'doux', messages: [], meals: [], memory: null, xp: [e] } as any)).rejects.toThrow();
    expect((await db.listXp('0000-01-01', '9999-12-31')).map(x => x.id)).toEqual(['keep']);
  });
  it('migration v2 → v3 : séries et victoires conservées, magasin XP créé', async () => {
    const name = 'migrate2-' + n++;
    const old = await openDB(name, 2, { upgrade(d) {
      d.createObjectStore('settings'); d.createObjectStore('messages', { keyPath: 'id' }).createIndex('sessionId', 'sessionId');
      d.createObjectStore('meals', { keyPath: 'id' }).createIndex('dayKey', 'dayKey'); d.createObjectStore('memory');
      d.createObjectStore('sets', { keyPath: 'id' }).createIndex('dayKey', 'dayKey'); d.createObjectStore('wins', { keyPath: 'id' }).createIndex('dayKey', 'dayKey');
    } });
    await old.put('sets', wset('s1', '2026-12-01'));
    old.close();
    const migrated = await openAppDb(name);
    expect((await migrated.listSets('2026-12-01', '2026-12-01')).length).toBe(1);
    await migrated.addXp(xp('a', '2026-12-01'));
    expect((await migrated.listXp('2026-12-01', '2026-12-01')).length).toBe(1);
  });
});

describe('AppDb lots 2 et 3', () => {
  it('séries : ajout, liste par jours (bornes incluses), suppression', async () => {
    for (const d of ['2026-11-30', '2026-12-01', '2026-12-02']) await db.addSet(wset('s' + d, d));
    expect((await db.listSets('2026-12-01', '2026-12-02')).map(s => s.dayKey)).toEqual(['2026-12-01', '2026-12-02']);
    await db.deleteSet('s2026-12-01');
    expect((await db.listSets('2026-11-01', '2026-12-31')).length).toBe(2);
  });
  it('victoires : ajout, liste, récentes en premier, suppression', async () => {
    await db.addWin(win('a', '2026-11-29'));
    await db.addWin(win('b', '2026-12-01'));
    await db.addWin(win('c', '2026-11-30'));
    expect((await db.listRecentWins(2)).map(w => w.id)).toEqual(['b', 'c']);
    expect((await db.listWins('2026-11-30', '2026-12-01')).map(w => w.id)).toEqual(['b', 'c']);
    await db.deleteWin('b');
    expect((await db.listRecentWins(5)).map(w => w.id)).toEqual(['c', 'a']);
  });
  it('la sauvegarde contient séries et victoires, et les restaure', async () => {
    await db.addSet(wset('s1', '2026-12-01'));
    await db.addWin(win('w1', '2026-12-01'));
    const b = await db.exportAll();
    expect(b.sets!.length).toBe(1);
    expect(b.wins!.length).toBe(1);
    await db.deleteSet('s1'); await db.deleteWin('w1');
    await db.importAll(b);
    expect((await db.listSets('2026-12-01', '2026-12-01')).length).toBe(1);
    expect((await db.listRecentWins(5)).length).toBe(1);
  });
  it('une sauvegarde du lot 1 (sans séries ni victoires) reste importable', async () => {
    const old = { version: 1 as const, exportedAt: 'x', reminderTime: null, voice: 'doux' as const, messages: [], meals: [], memory: null };
    await expect(db.importAll(old)).resolves.toBeUndefined();
  });
  it.each([
    ['série sans exercice', (b: any) => { b.sets = [{ ...wset('s', '2026-12-01'), exercise: '' }]; }],
    ['répétitions invalides', (b: any) => { b.sets = [{ ...wset('s', '2026-12-01'), reps: 0 }]; }],
    ['charge négative', (b: any) => { b.sets = [{ ...wset('s', '2026-12-01'), weightKg: -3 }]; }],
    ['victoire sans texte', (b: any) => { b.wins = [{ ...win('w', '2026-12-01'), text: 5 }]; }],
    ['jour mal formé', (b: any) => { b.sets = [{ ...wset('s', '2026-1-5') }]; }],
    ['exercice trop long', (b: any) => { b.sets = [{ ...wset('s', '2026-12-01'), exercise: 'x'.repeat(61) }]; }],
    ['victoire trop longue', (b: any) => { b.wins = [{ ...win('w', '2026-12-01'), text: 'x'.repeat(281) }]; }],
    ['sets pas un tableau', (b: any) => { b.sets = 'non'; }],
  ])('sauvegarde invalide (%s) : rien n\'est effacé', async (_n, breakIt) => {
    await db.addSet(wset('keep', '2026-12-01'));
    await db.addWin(win('keepw', '2026-12-01'));
    const b: any = { version: 1, exportedAt: 'x', reminderTime: null, voice: 'doux', messages: [], meals: [], memory: null };
    breakIt(b);
    await expect(db.importAll(b)).rejects.toThrow();
    expect((await db.listSets('2026-12-01', '2026-12-01')).map(s => s.id)).toEqual(['keep']);
    expect((await db.listRecentWins(5)).map(w => w.id)).toEqual(['keepw']);
  });
  it("migration v1 → v2 : les données du lot 1 sont conservées, les nouveaux magasins apparaissent", async () => {
    const name = 'migrate-' + n++;
    const old = await openDB(name, 1, { upgrade(d) {
      d.createObjectStore('settings'); d.createObjectStore('messages', { keyPath: 'id' }).createIndex('sessionId', 'sessionId');
      d.createObjectStore('meals', { keyPath: 'id' }).createIndex('dayKey', 'dayKey'); d.createObjectStore('memory');
    } });
    await old.put('meals', meal('m1', '2026-12-01'));
    await old.put('settings', { apiKey: 'sk-keep', reminderTime: null, voice: 'doux' }, 'main');
    old.close();
    const migrated = await openAppDb(name);
    expect((await migrated.listMeals('2026-12-01', '2026-12-01')).length).toBe(1);
    expect((await migrated.getSettings()).apiKey).toBe('sk-keep');
    await migrated.addSet(wset('s1', '2026-12-01'));
    expect((await migrated.listSets('2026-12-01', '2026-12-01')).length).toBe(1);
  });
});

describe('AppDb', () => {
  it('réglages par défaut puis fusionnés', async () => {
    expect(await db.getSettings()).toEqual({ apiKey: null, reminderTime: null, voice: 'batman', showXp: true, imageKey: null, favorites: [], observationStart: null, observationEnd: null });
    await db.saveSettings({ apiKey: 'sk-1' });
    const s = await db.saveSettings({ voice: 'tyler' });
    expect(s).toEqual({ apiKey: 'sk-1', reminderTime: null, voice: 'tyler', showXp: true, imageKey: null, favorites: [], observationStart: null, observationEnd: null });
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
    expect(await db.getSettings()).toEqual({ apiKey: 'sk-keep', reminderTime: '22:00', voice: 'doux', showXp: true, imageKey: null, favorites: [], observationStart: null, observationEnd: null });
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

describe('favoris de recettes', () => {
  it('vides par défaut, enregistrés dans les réglages, sauvegardés et restaurés', async () => {
    const db = await openAppDb('fav-' + Math.random());
    expect((await db.getSettings()).favorites).toEqual([]);
    await db.saveSettings({ favorites: ['porridge', 'g:diner:5'] });
    const b = await db.exportAll();
    expect(b.favorites).toEqual(['porridge', 'g:diner:5']);
    const db2 = await openAppDb('fav2-' + Math.random());
    await db2.importAll(b);
    expect((await db2.getSettings()).favorites).toEqual(['porridge', 'g:diner:5']);
  });
  it('une ancienne sauvegarde sans favoris les laisse intacts ; une sauvegarde mal formée est refusée', async () => {
    const db = await openAppDb('fav3-' + Math.random());
    await db.saveSettings({ favorites: ['crumble'] });
    const b = await db.exportAll();
    delete (b as any).favorites;
    await db.importAll(b);
    expect((await db.getSettings()).favorites).toEqual(['crumble']);
    await expect(db.importAll({ ...b, favorites: ['<x>'] } as any)).rejects.toThrow();
    await expect(db.importAll({ ...b, favorites: 'x' } as any)).rejects.toThrow();
  });
});

describe('observation : champs de repas et période', () => {
  it('période vide par défaut ; repas enrichi et dates sauvegardés puis restaurés', async () => {
    const db = await openAppDb('obs-' + Math.random());
    expect(await db.getSettings()).toMatchObject({ observationStart: null, observationEnd: null });
    await db.saveSettings({ observationStart: '2026-12-01', observationEnd: '2026-12-14' });
    await db.addMeal({ ...meal('m1', '2026-12-01'), recipeId: 'porridge', mood: 'Tension', context: 'avant la réunion', eatenAt: '2026-12-01T07:30:00.000Z' });
    const b = await db.exportAll();
    expect(b.observationStart).toBe('2026-12-01');
    expect(b.observationEnd).toBe('2026-12-14');
    const db2 = await openAppDb('obs2-' + Math.random());
    await db2.importAll(b);
    expect(await db2.getSettings()).toMatchObject({ observationStart: '2026-12-01', observationEnd: '2026-12-14' });
    expect((await db2.listMeals('2026-12-01', '2026-12-01'))[0]).toMatchObject({ recipeId: 'porridge', mood: 'Tension', context: 'avant la réunion' });
  });
  it('une ancienne sauvegarde sans période la laisse intacte', async () => {
    const db = await openAppDb('obs3-' + Math.random());
    await db.saveSettings({ observationStart: '2026-12-01', observationEnd: null });
    const b = await db.exportAll();
    delete (b as any).observationStart; delete (b as any).observationEnd;
    await db.importAll(b);
    expect((await db.getSettings()).observationStart).toBe('2026-12-01');
  });
  it('sauvegardes mal formées refusées', async () => {
    const db = await openAppDb('obs4-' + Math.random());
    const base = await db.exportAll();
    const bad = (m: unknown) => expect(db.importAll({ ...base, meals: [m] } as any)).rejects.toThrow();
    await bad({ ...meal('m1', '2026-12-01'), mood: 'x' });
    await bad({ ...meal('m1', '2026-12-01'), context: 'a'.repeat(141) });
    await bad({ ...meal('m1', '2026-12-01'), eatenAt: 'abc' });
    await bad({ ...meal('m1', '2026-12-01'), recipeId: '<x>' });
    await expect(db.importAll({ ...base, observationStart: '2026-13-40' } as any)).rejects.toThrow();
  });

  it("une suppression est mémorisée dans la sauvegarde (pour la synchronisation) ; liste invalide refusée", async () => {
    const db = await openAppDb('del-' + Math.random());
    await db.addMeal({ id: 'x', dayKey: '2026-12-01', createdAt: '2026-12-01T12:00:00.000Z', text: 'a', kcalMin: null, kcalMax: null });
    await db.deleteMeal('x');
    const b = await db.exportAll();
    expect(b.deleted).toEqual(['x']);
    await expect(db.importAll({ ...b, deleted: [1 as any] })).rejects.toThrow();
  });

  it("points d'humeur : ajout, liste par jour, sauvegarde aller-retour, validation, suppression mémorisée", async () => {
    const db = await openAppDb('chk-' + Math.random());
    await db.addCheckin({ id: 'c1', dayKey: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', mood: 'Joie' });
    await db.addCheckin({ id: 'c2', dayKey: '2026-12-02', createdAt: '2026-12-02T10:00:00.000Z', mood: 'Ennui' });
    expect((await db.listCheckins('2026-12-01', '2026-12-01')).map(c => c.id)).toEqual(['c1']);
    const b = await db.exportAll();
    expect(b.checkins!.length).toBe(2);
    const other = await openAppDb('chk2-' + Math.random());
    await other.importAll(b);
    expect((await other.listCheckins('2026-12-01', '2026-12-02')).length).toBe(2);
    await expect(other.importAll({ ...b, checkins: [{ id: 'x', dayKey: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z', mood: 'Furieux' as any }] })).rejects.toThrow();
    await other.deleteCheckin('c1');
    expect((await other.exportAll()).deleted).toContain('c1');
    const { checkins: _omit, ...old } = b;
    await other.importAll(old as any); // ancienne sauvegarde : les points d'humeur existants restent
    expect((await other.listCheckins('2026-12-02', '2026-12-02')).length).toBe(1);
  });
});
