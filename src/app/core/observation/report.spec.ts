import { buildReport, reportToMarkdown, REPORT_NOTE, formatInterval } from './report';
import { makeTestDeps } from '../../testing/helpers';
import { Meal } from '../types';

const local = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).toISOString();
let n = 0;
const meal = (day: number, h: number, m: number, text: string, extra: Partial<Meal> = {}): Meal =>
  ({ id: 'm' + n++, dayKey: `2026-12-${String(h < 4 ? day - 1 : day).padStart(2, '0')}`, createdAt: local(day, h, m), text, kcalMin: null, kcalMax: null, ...extra });
const NOW = new Date(2026, 11, 5, 15, 0);
const period = { start: '2026-12-01', end: '2026-12-14' };
const BANNED = /trop|pas assez|mauvais|objectif|poids|régime|supprimer|sauter|sans féculents|compenser|record|série/i;

async function setup() { return makeTestDeps(undefined, NOW); }

describe('formatInterval', () => {
  it('minutes et heures, en toutes lettres courtes', () => {
    expect(formatInterval(45)).toBe('45 min');
    expect(formatInterval(270)).toBe('4 h 30');
    expect(formatInterval(240)).toBe('4 h');
  });
});

describe('buildReport — repas et intervalles', () => {
  it('une ligne par jour, intervalles entre repas consécutifs du jour', async () => {
    const deps = await setup();
    await deps.db.addMeal(meal(2, 8, 0, 'porridge'));
    await deps.db.addMeal(meal(2, 12, 30, 'omelette', { mood: 'Ça va' }));
    await deps.db.addMeal(meal(2, 20, 0, 'pâtes', { context: 'après le sport' }));
    const r = await buildReport(deps.db, period, NOW);
    const d = r.days.find(x => x.dayKey === '2026-12-02')!;
    expect(d.meals.map(m => m.time)).toEqual(['08:00', '12:30', '20:00']);
    expect(d.meals[1].mood).toBe('Ça va');
    expect(d.meals[2].context).toBe('après le sport');
    expect(d.intervals).toEqual(['4 h 30', '7 h 30']);
  });
  it("0 ou 1 repas : aucun intervalle ; jamais l'intervalle de la nuit", async () => {
    const deps = await setup();
    await deps.db.addMeal(meal(2, 20, 0, 'pâtes'));
    await deps.db.addMeal(meal(3, 8, 0, 'pain'));
    const r = await buildReport(deps.db, period, NOW);
    expect(r.days.find(x => x.dayKey === '2026-12-02')!.intervals).toEqual([]);
    expect(r.days.find(x => x.dayKey === '2026-12-03')!.intervals).toEqual([]);
    expect(r.days.find(x => x.dayKey === '2026-12-04')!.meals).toEqual([]);
  });
  it("un repas corrigé (eatenAt) est classé à l'heure corrigée", async () => {
    const deps = await setup();
    await deps.db.addMeal(meal(2, 22, 0, 'pain', { eatenAt: local(2, 19, 15), createdAt: local(2, 22, 0) }));
    const d = (await buildReport(deps.db, period, NOW)).days.find(x => x.dayKey === '2026-12-02')!;
    expect(d.meals[0].time).toBe('19:15');
  });
  it('les jours après aujourd\'hui ne sont pas listés', async () => {
    const deps = await setup();
    const r = await buildReport(deps.db, period, NOW);
    expect(r.days.map(d => d.dayKey)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
  });
});

describe('buildReport — totaux, soirées, séances, protéines', () => {
  it("totaux estimés : jours passés seulement (jamais aujourd'hui), repas sans chiffres comptés à part", async () => {
    const deps = await setup();
    await deps.db.addMeal(meal(4, 12, 0, 'riz', { kcalMin: 500, kcalMax: 700 }));
    await deps.db.addMeal(meal(4, 19, 0, 'pâtes', { kcalMin: 600, kcalMax: 800 }));
    await deps.db.addMeal(meal(4, 21, 0, 'fruit'));
    await deps.db.addMeal(meal(5, 12, 0, 'riz', { kcalMin: 500, kcalMax: 700 }));
    const r = await buildReport(deps.db, period, NOW);
    expect(r.totals).toEqual([{ dayKey: '2026-12-04', kcalMin: 1100, kcalMax: 1500, uncounted: 1 }]);
  });
  it("soirées : jours où la personne a écrit au coach entre 18 h et 4 h, sans lien de cause", async () => {
    const deps = await setup();
    await deps.db.addMessage({ id: 'a', sessionId: 's1', role: 'user', text: 'ça ne va pas', createdAt: local(3, 21, 0) });
    await deps.db.addMessage({ id: 'b', sessionId: 's2', role: 'user', text: 'bonjour', createdAt: local(4, 10, 0) });
    await deps.db.addMessage({ id: 'c', sessionId: 's3', role: 'coach', text: 'je suis là', createdAt: local(2, 22, 0) });
    await deps.db.addMessage({ id: 'd', sessionId: 's4', role: 'user', text: 'tard', createdAt: local(5, 1, 30) });
    const r = await buildReport(deps.db, period, NOW);
    expect(r.evenings).toEqual(['2026-12-03', '2026-12-04']);
  });
  it('séances : jours et noms distincts, sans répétitions ni charges', async () => {
    const deps = await setup();
    await deps.db.addSet({ id: 's1', dayKey: '2026-12-02', createdAt: local(2, 18), exercise: 'Squat', reps: 8, weightKg: 40 });
    await deps.db.addSet({ id: 's2', dayKey: '2026-12-02', createdAt: local(2, 18, 5), exercise: 'Squat', reps: 8, weightKg: 40 });
    await deps.db.addSet({ id: 's3', dayKey: '2026-12-02', createdAt: local(2, 18, 9), exercise: 'Rowing', reps: 10, weightKg: null });
    const r = await buildReport(deps.db, period, NOW);
    expect(r.training).toEqual([{ dayKey: '2026-12-02', exercises: ['Squat', 'Rowing'] }]);
    expect(JSON.stringify(r.training)).not.toMatch(/40|reps|weight/);
  });
  it('protéines : repas de recette (via son contenu), texte libre (mots-clés), le reste à part', async () => {
    const deps = await setup();
    await deps.db.addMeal(meal(2, 8, 0, 'Skyr, fruits rouges et granola', { recipeId: 'skyr-fruits' }));
    await deps.db.addMeal(meal(2, 12, 0, 'omelette aux champignons'));
    await deps.db.addMeal(meal(2, 19, 0, 'des pâtes'));
    await deps.db.addMeal(meal(3, 12, 0, 'Pomme et beurre de cacahuète', { recipeId: 'pomme-cacahuete' }));
    const r = await buildReport(deps.db, period, NOW);
    expect(r.protein).toEqual({ fromRecipes: 2, keywordHits: 1, unknown: 1 });
  });
});

describe('reportToMarkdown', () => {
  it('période vide : le dit calmement, avec la phrase fixe', async () => {
    const deps = await setup();
    const md = reportToMarkdown(await buildReport(deps.db, period, NOW));
    expect(md).toContain('Rien de noté sur cette période');
    expect(md).toContain(REPORT_NOTE);
  });
  it('les phrases écrites par l\'appli ne contiennent aucun mot interdit', async () => {
    const deps = await setup();
    await deps.db.addMeal(meal(2, 8, 0, 'porridge', { recipeId: 'porridge', mood: 'Tension', kcalMin: 400, kcalMax: 500 }));
    await deps.db.addMeal(meal(2, 12, 30, 'omelette'));
    await deps.db.addMessage({ id: 'a', sessionId: 's1', role: 'user', text: 'x', createdAt: local(2, 21, 0) });
    await deps.db.addSet({ id: 's1', dayKey: '2026-12-02', createdAt: local(2, 18), exercise: 'Squat', reps: 8, weightKg: 40 });
    const md = reportToMarkdown(await buildReport(deps.db, period, NOW));
    expect(md).not.toMatch(BANNED);
    expect(md).toMatch(/intervalle/i);
    expect(md).toMatch(/estimation/i);
  });
  it('texte de la personne cité tel quel mais échappé ; aucune clé ni conversation', async () => {
    const deps = await setup();
    await deps.db.saveSettings({ apiKey: 'sk-ant-secret', imageKey: 'sk-img-secret' });
    await deps.db.addMeal(meal(2, 8, 0, '# pain *sec*\n- [lien](http://x)', { context: '<b>vite</b>' }));
    await deps.db.addMessage({ id: 'a', sessionId: 's1', role: 'user', text: 'MESSAGE-PRIVE', createdAt: local(2, 21, 0) });
    const md = reportToMarkdown(await buildReport(deps.db, period, NOW));
    expect(md).not.toContain('sk-ant-secret');
    expect(md).not.toContain('sk-img-secret');
    expect(md).not.toContain('MESSAGE-PRIVE');
    expect(md).toContain('pain');
    expect(md).not.toMatch(/^#\s*pain/m);
    expect(md).not.toMatch(/<b>/);
    expect(md.split('\n').filter(l => l.includes('pain')).length).toBe(1);
  });

  it("un repas ajouté après coup n'a ni heure ni intervalle, et le dit", async () => {
    const deps = await makeTestDeps();
    const k = '2026-12-01';
    const at = (h: number) => new Date(2026, 11, 1, h, 0).toISOString();
    await deps.db.addMeal({ id: 'a', dayKey: k, createdAt: at(8), text: 'café', kcalMin: null, kcalMax: null });
    await deps.db.addMeal({ id: 'b', dayKey: k, createdAt: at(13), text: 'riz', kcalMin: null, kcalMax: null });
    await deps.db.addMeal({ id: 'c', dayKey: k, createdAt: at(22), text: 'oubli', kcalMin: null, kcalMax: null, late: true });
    const r = await buildReport(deps.db, { start: k, end: k }, new Date(2026, 11, 1, 23, 0));
    expect(r.days[0].intervals).toEqual(['5 h']);
    expect(r.days[0].meals.map(m => m.time)).toEqual(['08:00', '13:00', '']);
    expect(reportToMarkdown(r)).toContain('heure non notée');
  });

  it("les points d'humeur sont décrits (heure, humeur), sans commentaire", async () => {
    const deps = await makeTestDeps();
    await deps.db.addCheckin({ id: 'c', dayKey: '2026-12-01', createdAt: new Date(2026, 11, 1, 9, 15).toISOString(), mood: 'Fatigue' });
    const r = await buildReport(deps.db, { start: '2026-12-01', end: '2026-12-01' }, new Date(2026, 11, 1, 23, 0));
    expect(r.checkins).toEqual([{ dayKey: '2026-12-01', items: [{ time: '09:15', mood: 'Fatigue' }] }]);
    expect(reportToMarkdown(r)).toContain('09:15 Fatigue');
  });
});
