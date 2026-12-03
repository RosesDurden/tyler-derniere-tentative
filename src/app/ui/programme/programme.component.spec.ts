import { TestBed } from '@angular/core/testing';
import { ProgrammeComponent } from './programme.component';
import { PROGRAMS } from '../../core/workout/library';

describe('ProgrammeComponent', () => {
  it('affiche deux séances, sans jour imposé, avec liens vers technique et carnet', async () => {
    TestBed.configureTestingModule({ imports: [ProgrammeComponent] });
    const f = TestBed.createComponent(ProgrammeComponent);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelectorAll('.program-session').length).toBe(PROGRAMS.length);
    expect(root.querySelectorAll('a.tech-link').length).toBe(8);
    expect(root.querySelector<HTMLAnchorElement>('a.log-link')!.getAttribute('href')).toMatch(/^#\/muscu\?exo=/);
    expect(root.textContent).not.toMatch(/lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|objectif|obligatoire/i);
    expect(root.textContent).toMatch(/professionnel/);
  });
});
