import { TestBed } from '@angular/core/testing';
import { ExercicesComponent } from './exercices.component';
import { EXERCISES } from '../../core/workout/library';

describe('ExercicesComponent', () => {
  it('liste les fiches, repliées ; au toucher, gestes et erreur fréquente', async () => {
    TestBed.configureTestingModule({ imports: [ExercicesComponent] });
    const f = TestBed.createComponent(ExercicesComponent);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const heads = root.querySelectorAll<HTMLElement>('button.exo-head');
    expect(heads.length).toBe(EXERCISES.length);
    expect(root.querySelector('.exo-body')).toBeNull();
    heads[0].click();
    await f.whenStable();
    expect(heads[0].getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelectorAll('.exo-body li').length).toBeGreaterThanOrEqual(3);
    expect(root.querySelector('.exo-mistake')).not.toBeNull();
    expect(root.textContent).toMatch(/douleur/);
  });
});
