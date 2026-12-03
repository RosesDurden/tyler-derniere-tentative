import { makeTestDeps } from '../../testing/helpers';
import { AiError, MODEL_COACH } from '../ai/client';
import { GUARDRAILS } from '../coach/guardrails';
import { buildWeeklyReview, EMPTY_REVIEW } from './weekly';

async function seeded(ask?: any) {
  const deps = await makeTestDeps(ask);
  await deps.db.addWin({ id: 'w1', dayKey: '2026-11-30', createdAt: '2026-11-30T20:00:00.000Z', text: 'Une longue marche' });
  await deps.db.addWin({ id: 'w2', dayKey: '2026-11-26', createdAt: '2026-11-26T20:00:00.000Z', text: 'Appelé une amie' });
  await deps.db.addWin({ id: 'old', dayKey: '2026-11-20', createdAt: '2026-11-20T20:00:00.000Z', text: 'Trop ancien' });
  await deps.db.addSet({ id: 's1', dayKey: '2026-11-29', createdAt: '2026-11-29T18:00:00.000Z', exercise: 'Squat', reps: 8, weightKg: 62.5 });
  await deps.db.addMeal({ id: 'm1', dayKey: '2026-11-30', createdAt: '2026-11-30T20:00:00.000Z', text: 'pizza maison', kcalMin: 800, kcalMax: 900 });
  return deps;
}

describe('buildWeeklyReview', () => {
  it("rien noté : phrase douce, l'IA n'est pas appelée", async () => {
    const deps = await makeTestDeps();
    const r = await buildWeeklyReview(deps);
    expect(r.text).toBe(EMPTY_REVIEW);
    expect(r.source).toBe('local');
    expect(deps.ask).not.toHaveBeenCalled();
    expect(EMPTY_REVIEW).not.toMatch(/raté|échec|faute|dois|manqu/i);
  });

  it("envoie à l'IA seulement les 7 derniers jours de victoires et les noms d'exercices : ni repas, ni calories, ni charges", async () => {
    const deps = await seeded(async () => 'Cette semaine, une longue marche et un appel à une amie : de belles choses.');
    const r = await buildWeeklyReview(deps);
    const req = deps.ask.mock.calls[0][0];
    const content = req.messages[0].content as string;
    expect(req.model).toBe(MODEL_COACH);
    expect(content).toContain('Une longue marche');
    expect(content).toContain('Appelé une amie');
    expect(content).toContain('Squat');
    expect(content).not.toContain('Trop ancien');
    expect(content).not.toMatch(/pizza|kcal|800|62|repas/i);
    expect(r.source).toBe('coach');
    expect(r.text).toContain('longue marche');
  });

  it("la mémoire du coach (soirs difficiles, nourriture…) n'entre jamais dans le bilan", async () => {
    const deps = await seeded(async () => 'Une belle semaine.');
    await deps.db.saveMemory('Soirs difficiles, crises de nourriture le soir.', deps.now());
    await buildWeeklyReview(deps);
    expect(deps.ask.mock.calls[0][0].system).not.toMatch(/Soirs difficiles|crises de nourriture|Ce que tu sais de la personne/);
  });

  it("le bilan est un récapitulatif de ce qui a été noté, en français neutre", async () => {
    const deps = await seeded(async () => 'Une belle semaine.');
    await buildWeeklyReview(deps);
    const sys = deps.ask.mock.calls[0][0].system as string;
    expect(sys).toMatch(/récapitulatif/);
    expect(sys).toMatch(/aucun accord au féminin ou au masculin/);
  });

  it('les consignes du coach et celles du bilan sont dans le système', async () => {
    const deps = await seeded(async () => 'Une belle semaine.');
    await buildWeeklyReview(deps);
    const sys = deps.ask.mock.calls[0][0].system as string;
    for (const g of GUARDRAILS) expect(sys).toContain(g);
    expect(sys).toMatch(/forces d'abord/);
    expect(sys).toMatch(/jamais de liste de ce qui ne va pas/);
  });

  it.each([
    'Tu as raté ta semaine.', "Tu n'as pas assez bougé.", 'Ton objectif est de continuer.', 'Garde ta série de séances.',
    'Pense à ton poids.', 'Surveille les calories.', 'Ton corps a changé.', '',
    'Tu as tenu toute la semaine.', 'Continue comme ça !', 'Bravo, semaine réussie !', 'Tu es plus forte que la semaine dernière.',
    'Tu devrais être fière.', 'Tu as fait des progrès, de mieux en mieux.', "Tu n'as pas dérapé.", 'Une semaine sans écart ni grignotage.',
    "Tu as su résister à la nourriture.", 'Ta silhouette change.', 'Ton physique évolue.', 'Tu as trop mangé.', 'Tu as rate\u0301 des choses.',
  ])('un texte qui juge ou touche au corps (%j) est remplacé par le bilan local', async bad => {
    const deps = await seeded(async () => bad);
    const r = await buildWeeklyReview(deps);
    expect(r.source).toBe('local');
    expect(r.text).toContain('Une longue marche');
  });

  it("sans IA (clé absente, réseau…), bilan local : ce qui a été noté, sans chiffre ni verdict", async () => {
    const deps = await seeded(async () => { throw new AiError('no-key'); });
    const r = await buildWeeklyReview(deps);
    expect(r.source).toBe('local');
    expect(r.text).toContain('Une longue marche');
    expect(r.text).toContain('Appelé une amie');
    expect(r.text).toContain('Squat');
    expect(r.text).not.toContain('Trop ancien');
    expect(r.text).not.toMatch(/\d|raté|échec|faute|dois|manqu|pas assez/i);
    expect(r.text).not.toMatch(/\b(seule?|fatigué|motivé)s?\b/i);
  });
});
