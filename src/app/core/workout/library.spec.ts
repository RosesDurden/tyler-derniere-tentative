import { EXERCISES, PROGRAMS, suggestNext, findExercise } from './library';
import { WorkoutSet } from '../types';

const s = (reps: number, weightKg: number | null): WorkoutSet => ({ id: 'x', dayKey: 'd', createdAt: 'c', exercise: 'e', reps, weightKg });
const allText = JSON.stringify([EXERCISES, PROGRAMS]);

describe('bibliothèque d\'exercices', () => {
  it('une dizaine de fiches complètes, identifiants uniques', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(EXERCISES.map(e => e.id)).size).toBe(EXERCISES.length);
    for (const e of EXERCISES) {
      expect(e.name.length).toBeGreaterThan(2);
      expect(e.muscles.length).toBeGreaterThan(2);
      expect(e.cues.length).toBeGreaterThanOrEqual(3);
      expect(e.mistake.length).toBeGreaterThan(10);
    }
  });
  it("findExercise retrouve une fiche par identifiant, null sinon", () => {
    expect(findExercise(EXERCISES[0].id)).toBe(EXERCISES[0]);
    expect(findExercise('inconnu')).toBeNull();
  });
  it("aucun mot sur le physique, le poids du corps, la perte de poids ou les calories", () => {
    expect(allText).not.toMatch(/corps|ventre|maigr|gros|minc|silhouette|physique|graisse|calori|régime|perdre|poids|fesses? (fermes|rondes)|sculpt/i);
  });
  it('français neutre : aucun accord au féminin ou au masculin sur la personne', () => {
    expect(allText).not.toMatch(/\b(prêt|prête|motivé|motivée|fort|forte)\b/i);
  });
});

describe('programmes de départ', () => {
  it('deux séances, chacune avec des exercices qui existent dans la bibliothèque', () => {
    expect(PROGRAMS.length).toBe(2);
    for (const p of PROGRAMS) {
      expect(p.exercises.length).toBeGreaterThanOrEqual(4);
      for (const x of p.exercises) {
        expect(findExercise(x.id)).not.toBeNull();
        expect(x.target).toMatch(/\d/);
      }
    }
  });
  it("aucun jour imposé, aucune série, aucun objectif : seulement des suggestions", () => {
    expect(allText).not.toMatch(/lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|streak|objectif|obligatoire|manqu/i);
  });
});

describe('suggestNext (seulement sur demande)', () => {
  it('sans charge : une répétition de plus sur une série', () => {
    expect(suggestNext([s(10, null), s(10, null)])).toMatch(/une répétition de plus/);
  });
  it("série la plus faible sous 12 répétitions : même charge, une répétition de plus", () => {
    const t = suggestNext([s(12, 40), s(10, 40), s(9, 40)]);
    expect(t).toMatch(/même charge/);
    expect(t).toMatch(/une répétition de plus/);
  });
  it('toutes les séries à 12 répétitions ou plus : proposer un peu plus lourd', () => {
    const t = suggestNext([s(12, 40), s(13, 40), s(12, 40)]);
    expect(t).toMatch(/un peu plus lourd/);
    expect(t).toMatch(/2,5 kg/);
  });
  it("toujours une porte de sortie, jamais de comparaison, de record ou d'obligation", () => {
    for (const sets of [[s(10, null)], [s(9, 40)], [s(12, 40)]]) {
      const t = suggestNext(sets);
      expect(t).toMatch(/c'est très bien aussi/);
      expect(t).not.toMatch(/mieux|record|battre|dois|il faut|objectif|raté|progr/i);
    }
  });
  it('liste vide : rien à proposer', () => expect(suggestNext([])).toBeNull());
});
