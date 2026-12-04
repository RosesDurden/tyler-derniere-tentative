import { AppDb } from '../db';
import { addDaysKey, dayKey } from '../dates';
import { findRecipe } from '../recipes-gen';

export const REPORT_NOTE = "Une estimation faite à la main peut se tromper d'un quart ou plus. Ce document décrit ce qui a été noté ; il ne conclut pas.";

export interface DayLine { dayKey: string; meals: { time: string; text: string; mood?: string; context?: string }[]; intervals: string[] }
export interface Report {
  period: { start: string; end: string };
  days: DayLine[];
  evenings: string[];
  checkins: { dayKey: string; items: { time: string; mood: string }[] }[];
  training: { dayKey: string; exercises: string[] }[];
  protein: { fromRecipes: number; keywordHits: number; unknown: number };
  totals: { dayKey: string; kcalMin: number; kcalMax: number; uncounted: number }[];
}

export function formatInterval(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const PROTEIN_WORDS = /œuf|oeuf|omelette|yaourt|skyr|fromage|lentille|pois chiche|tofu|haricot|tempeh|houmous|falafel/i;

export async function buildReport(db: AppDb, period: { start: string; end: string }, now: Date): Promise<Report> {
  const today = dayKey(now);
  const last = period.end < today ? period.end : today;
  const meals = await db.listMeals(period.start, last);
  const sets = await db.listSets(period.start, last);
  const checks = await db.listCheckins(period.start, last);
  const messages = (await db.exportAll()).messages;

  const days: DayLine[] = [];
  for (let k = period.start; k <= last; k = addDaysKey(k, 1)) {
    const ofDay = meals.filter(m => m.dayKey === k);
    // Les repas ajoutés ou déplacés après coup n'ont pas d'heure fiable : ni heure affichée, ni intervalle.
    const timed = ofDay.filter(m => !m.late)
      .map(m => ({ at: new Date(m.eatenAt ?? m.createdAt), m }))
      .sort((a, b) => a.at.getTime() - b.at.getTime());
    const intervals: string[] = [];
    for (let i = 1; i < timed.length; i++) intervals.push(formatInterval(Math.round((timed[i].at.getTime() - timed[i - 1].at.getTime()) / 60000)));
    const extra = (m: { mood?: string; context?: string }) => ({ ...(m.mood ? { mood: m.mood } : {}), ...(m.context ? { context: m.context } : {}) });
    days.push({
      dayKey: k, intervals,
      meals: [
        ...timed.map(({ at, m }) => ({ time: hhmm(at), text: m.text, ...extra(m) })),
        ...ofDay.filter(m => m.late).map(m => ({ time: '', text: m.text, ...extra(m) })),
      ],
    });
  }

  const evenings = [...new Set(messages
    .filter(x => x.role === 'user')
    .map(x => new Date(x.createdAt))
    .filter(d => d.getHours() >= 18 || d.getHours() < 4)
    .map(d => dayKey(d))
    .filter(k => k >= period.start && k <= last))].sort();

  const training = [...new Set(sets.map(s => s.dayKey))].sort().map(k => ({
    dayKey: k,
    exercises: [...new Set(sets.filter(s => s.dayKey === k).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(s => s.exercise))],
  }));

  const protein = { fromRecipes: 0, keywordHits: 0, unknown: 0 };
  for (const m of meals) {
    const recipe = m.recipeId ? findRecipe(m.recipeId) : null;
    if (recipe && /protéines/i.test(recipe.contains)) protein.fromRecipes++;
    else if (!m.recipeId && PROTEIN_WORDS.test(m.text)) protein.keywordHits++;
    else protein.unknown++;
  }

  const yesterday = addDaysKey(today, -1);
  const totals: Report['totals'] = [];
  for (const d of days) {
    if (d.dayKey > yesterday) continue;
    const ofDay = meals.filter(m => m.dayKey === d.dayKey);
    const counted = ofDay.filter(m => m.kcalMin !== null && m.kcalMax !== null);
    if (counted.length === 0) continue;
    totals.push({
      dayKey: d.dayKey,
      kcalMin: counted.reduce((s, m) => s + m.kcalMin!, 0),
      kcalMax: counted.reduce((s, m) => s + m.kcalMax!, 0),
      uncounted: ofDay.length - counted.length,
    });
  }
  const checkins = [...new Set(checks.map(c => c.dayKey))].sort().map(k => ({
    dayKey: k,
    items: checks.filter(c => c.dayKey === k).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(c => ({ time: hhmm(new Date(c.createdAt)), mood: c.mood })),
  }));
  return { period, days, evenings, checkins, training, protein, totals };
}

/** Le texte de la personne est cité tel quel, mais rendu inoffensif pour le Markdown. */
const esc = (t: string) => t.replace(/[<>]/g, '').replace(/[\\`*_{}\[\]()#+!|~]/g, c => '\\' + c).replace(/\s+/g, ' ').trim();

export function reportToMarkdown(r: Report): string {
  const out: string[] = [`# Observation du ${r.period.start} au ${r.period.end}`, '', REPORT_NOTE, ''];
  const nothing = r.days.every(d => d.meals.length === 0) && r.training.length === 0 && r.evenings.length === 0 && r.checkins.length === 0;
  if (nothing) return [...out, 'Rien de noté sur cette période.', ''].join('\n');

  out.push('## Journées', '');
  for (const d of r.days) {
    out.push(`### ${d.dayKey}`);
    if (d.meals.length === 0) { out.push('Rien noté ce jour-là.', ''); continue; }
    for (const m of d.meals) out.push(`- ${m.time || 'heure non notée'} : « ${esc(m.text)} »${m.mood ? ` · humeur : ${m.mood}` : ''}${m.context ? ` · contexte : « ${esc(m.context)} »` : ''}`);
    if (d.intervals.length) out.push('', `Intervalles entre les repas : ${d.intervals.join(', ')}.`);
    out.push('');
  }

  out.push('## Soirées où tu as écrit au coach', '', 'Affichées à côté des repas du jour, sans lien de cause.', '');
  if (r.evenings.length === 0) out.push('Aucune sur cette période.');
  for (const k of r.evenings) {
    const d = r.days.find(x => x.dayKey === k);
    const moods = d?.meals.filter(m => m.mood).map(m => m.mood).join(', ');
    out.push(`- ${k} : repas à ${d?.meals.map(m => m.time).filter(Boolean).join(', ') || 'aucune heure notée'}${moods ? ` · humeurs : ${moods}` : ''}${d?.intervals.length ? ` · intervalles : ${d.intervals.join(', ')}` : ''}`);
  }
  out.push('', '## Humeurs notées', '', 'Notées par toi, à un moment donné de la journée.', '');
  if (r.checkins.length === 0) out.push('Aucune notée sur cette période.');
  for (const c of r.checkins) out.push(`- ${c.dayKey} : ${c.items.map(i => `${i.time} ${i.mood}`).join(', ')}`);
  out.push('', "## Entraînements notés dans l'appli", '', "Ce que tu fais ailleurs (Liftoff, cardio…) n'y figure pas.", '');
  if (r.training.length === 0) out.push('Aucun noté sur cette période.');
  for (const t of r.training) out.push(`- ${t.dayKey} : ${t.exercises.map(esc).join(', ')}`);

  out.push('', '## Repères sur les protéines (approximatifs)', '',
    `- Repas de recettes contenant des sources de protéines : ${r.protein.fromRecipes}`,
    `- Repas écrits à la main où un mot l'indique : ${r.protein.keywordHits}`,
    `- Repas non reconnus : ${r.protein.unknown} (ce n'est pas la même chose qu'une absence)`);

  out.push('', '## Totaux estimés des jours passés (estimation)', '');
  if (r.totals.length === 0) out.push('Aucun chiffre noté sur les jours passés.');
  for (const t of r.totals) out.push(`- ${t.dayKey} : environ ${t.kcalMin} à ${t.kcalMax} kcal (estimation)${t.uncounted ? ` · ${t.uncounted} repas noté(s) sans chiffres, non compté(s)` : ''}`);
  out.push('');
  return out.join('\n');
}
