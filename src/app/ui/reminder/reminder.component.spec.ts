import { TestBed } from '@angular/core/testing';
import { ReminderComponent, reminderSteps } from './reminder.component';
import { SettingsComponent } from '../settings/settings.component';
import { DEPS } from '../../core/deps';
import { makeTestDeps } from '../../testing/helpers';

describe('reminderSteps', () => {
  it("le guide contient l'heure choisie et au moins 5 étapes", () => {
    const steps = reminderSteps('21:30');
    expect(steps.length).toBeGreaterThanOrEqual(5);
    expect(steps.join(' ')).toContain('21:30');
  });
  it("sans heure choisie, le guide reste utilisable", () => {
    const steps = reminderSteps(null);
    expect(steps.length).toBeGreaterThanOrEqual(5);
    expect(steps.join(' ')).toContain('Raccourcis');
    expect(steps.join(' ')).toContain('Heure de la journée');
    expect(steps.join(' ')).toMatch(/icône/);
  });
});

describe("réglage de l'heure du rappel", () => {
  it("l'heure se règle dans les réglages et se retrouve dans le guide", async () => {
    const deps = await makeTestDeps();
    const wait = async (f: { whenStable(): Promise<unknown> }) => { await f.whenStable(); await new Promise(r => setTimeout(r, 40)); await f.whenStable(); };
    TestBed.configureTestingModule({ imports: [SettingsComponent, ReminderComponent], providers: [{ provide: DEPS, useValue: deps }] });
    const s = TestBed.createComponent(SettingsComponent);
    await wait(s);
    const input = (s.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#reminder-time')!;
    input.value = '21:45';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await wait(s);
    expect((await deps.db.getSettings()).reminderTime).toBe('21:45');
    expect((s.nativeElement as HTMLElement).querySelector('a[href="#/rappel"]')).not.toBeNull();
    const r = TestBed.createComponent(ReminderComponent);
    await wait(r);
    expect((r.nativeElement as HTMLElement).textContent).toContain('21:45');
  });
});
