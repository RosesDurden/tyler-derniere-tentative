import { observationState, startObservation, stopObservation } from './period';
import { makeTestDeps } from '../../testing/helpers';
import { Settings } from '../types';

const settings = (start: string | null, end: string | null): Settings =>
  ({ apiKey: null, reminderTime: null, voice: 'batman', showXp: true, imageKey: null, favorites: [], observationStart: start, observationEnd: end });
const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

describe('observationState', () => {
  it('aucune période', () => expect(observationState(settings(null, null), at(2026, 12, 3))).toEqual({ state: 'none' }));
  it('jour 1 le jour du début, fin = début + 13 jours', () => {
    expect(observationState(settings('2026-12-03', null), at(2026, 12, 3))).toEqual({ state: 'active', start: '2026-12-03', day: 1, end: '2026-12-16' });
  });
  it('jour 14 encore actif, jour 15 terminé (fin = jour 14)', () => {
    expect(observationState(settings('2026-12-03', null), at(2026, 12, 16))).toMatchObject({ state: 'active', day: 14 });
    expect(observationState(settings('2026-12-03', null), at(2026, 12, 17))).toEqual({ state: 'finished', start: '2026-12-03', end: '2026-12-16' });
  });
  it('arrêtée : terminée avec la fin enregistrée', () => {
    expect(observationState(settings('2026-12-03', '2026-12-07'), at(2026, 12, 9))).toEqual({ state: 'finished', start: '2026-12-03', end: '2026-12-07' });
  });
  it('avant 04:00 on est encore la veille', () => {
    expect(observationState(settings('2026-12-03', null), at(2026, 12, 4, 3, 30))).toMatchObject({ state: 'active', day: 1 });
    expect(observationState(settings('2026-12-03', null), at(2026, 12, 4, 4, 1))).toMatchObject({ state: 'active', day: 2 });
  });
});

describe('start / stop', () => {
  it('démarrer fixe le début à aujourd\'hui et efface une fin précédente', async () => {
    const deps = await makeTestDeps();
    await deps.db.saveSettings({ observationStart: '2026-11-01', observationEnd: '2026-11-14' });
    await startObservation(deps);
    expect(await deps.db.getSettings()).toMatchObject({ observationStart: '2026-12-01', observationEnd: null });
  });
  it('arrêter fixe la fin à aujourd\'hui', async () => {
    const deps = await makeTestDeps();
    await startObservation(deps);
    await stopObservation(deps);
    expect(await deps.db.getSettings()).toMatchObject({ observationStart: '2026-12-01', observationEnd: '2026-12-01' });
  });
  it('arrêter sans période ne fait rien', async () => {
    const deps = await makeTestDeps();
    await stopObservation(deps);
    expect(await deps.db.getSettings()).toMatchObject({ observationStart: null, observationEnd: null });
  });
});
