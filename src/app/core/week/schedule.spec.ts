import { buildWeek, dayType, emptyWeek, timeline } from './schedule';
import { questsDone } from '../xp/xp';

const ids = (dow: number, p: { telework: boolean; gym: boolean }) => timeline(dow, p).map(e => `${e.time} ${e.id}`);

describe('timeline', () => {
  it('télétravail : 8 h, pas de collation le matin, déjeuner 12 h 30 + dessert, collation l\'après-midi', () => {
    const t = ids(1, { telework: true, gym: false });
    expect(t).toContain('08:00 pdj'); expect(t).toContain('12:30 dej'); expect(t).toContain('13:15 dessert'); expect(t).toContain('16:00 collation-aprem');
    expect(t.some(x => x.includes('collation-matin'))).toBe(false);
  });
  it('bureau + salle : 5 h, 10 h, 11 h 45, muscu 12 h 30, déjeuner 14 h, 16 h, dîner 19 h', () => {
    expect(ids(0, { telework: false, gym: true })).toEqual(['05:00 lever', '05:15 pdj', '10:00 collation-matin', '11:45 avant-sport', '12:30 muscu', '14:00 dej', '16:00 collation-aprem', '19:00 diner']);
  });
  it('bureau sans salle : pas de collation avant le sport, déjeuner 12 h 30', () => {
    const t = ids(2, { telework: false, gym: false });
    expect(t).toContain('12:30 dej'); expect(t.some(x => x.includes('avant-sport') || x.includes('muscu'))).toBe(false);
  });
  it('week-end = jour libre, sauf télétravail coché', () => {
    expect(dayType(5, { telework: false, gym: false })).toBe('libre');
    expect(dayType(0, { telework: false, gym: false })).toBe('bureau');
    expect(dayType(0, { telework: true, gym: false })).toBe('teletravail');
  });
});

describe('buildWeek', () => {
  it('sept jours, ni œuf ni viande ni poisson, repas principaux complets, pas de plat répété, déterministe', () => {
    const st = emptyWeek();
    st.days[1].telework = true; st.days[0].gym = true;
    const w = buildWeek('2026-11-30', st);
    expect(w.length).toBe(7);
    expect(buildWeek('2026-11-30', st).map(d => d.map(c => c.recipe?.id))).toEqual(w.map(d => d.map(c => c.recipe?.id)));
    const ids = w.flat().filter(c => c.recipe).map(c => c.recipe!.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of w.flat()) {
      if (!c.recipe) continue;
      const txt = [c.recipe.title, ...c.recipe.ingredients].join(' ');
      expect(txt).not.toMatch(/œuf|oeuf|viande|poulet|poisson|thon|saumon|jambon|lardon/i);
      if (c.entry.main) expect(c.recipe.contains).toMatch(/protéines/i);
    }
  });
  it('« Changer » donne un autre plat', () => {
    const st = emptyWeek();
    const a = buildWeek('2026-11-30', st)[0].find(c => c.entry.id === 'dej')!.recipe!.id;
    st.offsets['0:dej'] = 1;
    expect(buildWeek('2026-11-30', st)[0].find(c => c.entry.id === 'dej')!.recipe!.id).not.toBe(a);
  });
});

describe('questsDone', () => {
  const ev = (kind: 'win' | 'meal' | 'set' | 'session', points: number) => ({ id: Math.random() + '', dayKey: 'd', createdAt: '', kind, points });
  it('barre ce qui est accompli aujourd\'hui', () => {
    expect(questsDone([]).win.done).toBe(false);
    const q = questsDone([ev('win', 15), ev('meal', 10), ev('session', 20)]);
    expect(q.win.done).toBe(true); expect(q.session.done).toBe(true);
    expect(q.note).toEqual({ done: false, progress: '1/3' }); expect(q.set.done).toBe(false);
    expect(questsDone([ev('meal', 10), ev('meal', 10), ev('meal', 10)]).pick.done).toBe(true);
  });
  it('tout est accompli une fois le plafond du jour atteint', () => {
    const q = questsDone([ev('session', 20), ev('win', 15), ev('meal', 10), ev('meal', 10), ev('set', 5)]);
    expect(Object.values(q).every(x => x.done)).toBe(true);
  });
});
