import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { dayKey } from '../../core/dates';
import { WorkoutSet } from '../../core/types';
import { awardForSet, levelFor, totalXp } from '../../core/xp/xp';
import { exerciseNames, formatSet, groupByExercise, lastTime, parseSetInput, pastSessions, saveSet } from '../../core/workout/sets';

export function dayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Musculation : un carnet, pas un tableau de bord. Aucun total, aucun record, aucune comparaison. */
@Component({
  selector: 'app-muscu',
  template: `
    <main class="screen muscu">
      <a href="#/">← Accueil</a>
      <h1>Muscu</h1>
      @if (showXp()) {
        <section id="xp">
          <p>Niveau {{ level().level }} · {{ level().name }} · {{ xp() }} XP</p>
          <progress [value]="level().progress" max="1" aria-label="Progression du niveau"></progress>
        </section>
        @if (gain() > 0) { <p id="xp-gain" role="status">+{{ gain() }} XP</p> }
      }

      <input id="set-exercise" aria-label="Exercice" list="exercise-names" placeholder="Exercice"
             [value]="exercise()" (input)="exercise.set($any($event.target).value)" />
      <datalist id="exercise-names">
        @for (n of names(); track n) { <option [value]="n"></option> }
      </datalist>
      @if (previous(); as prev) {
        <p id="last-time" class="note">La dernière fois : {{ describe(prev) }}</p>
      }
      <input id="set-reps" aria-label="Répétitions" type="text" inputmode="numeric" placeholder="Répétitions"
             [value]="reps()" (input)="reps.set($any($event.target).value)" />
      <input id="set-weight" aria-label="Charge en kilos (facultatif)" type="text" inputmode="decimal" placeholder="Charge en kg (si tu veux)"
             [value]="weight()" (input)="weight.set($any($event.target).value)" />
      <button id="add-set" type="button" (click)="add()">Ajouter la série</button>
      @if (hint()) { <p id="set-hint" role="status" class="note">Il me faut un exercice et un nombre de répétitions (la charge est facultative).</p> }

      <section id="today-sets">
        <h2>Aujourd'hui</h2>
        @for (g of today(); track g.exercise) {
          <div class="exercise-group">
            <h3>{{ g.exercise }}</h3>
            <ul>
              @for (s of g.sets; track s.id) {
                <li class="set-item">{{ format(s) }} <button type="button" class="delete-set" [attr.aria-label]="'Supprimer : ' + g.exercise + ' ' + format(s)" (click)="remove(s.id)">Supprimer</button></li>
              }
            </ul>
          </div>
        }
      </section>

      @if (sessions().length) {
        <section id="past-sessions">
          <h2>Séances passées</h2>
          @for (d of sessions(); track d.dayKey) {
            <button type="button" class="past-day" [attr.aria-expanded]="open() === d.dayKey" (click)="toggle(d.dayKey)">{{ label(d.dayKey) }} · {{ d.exercises.join(', ') }}</button>
            @if (open() === d.dayKey) {
              <div class="past-detail">
                @for (g of detail(d.dayKey); track g.exercise) {
                  <p><strong>{{ g.exercise }}</strong> : {{ describe(g.sets) }}</p>
                }
              </div>
            }
          }
        </section>
      }
    </main>
  `,
})
export class MuscuComponent implements OnInit {
  private deps = inject(DEPS);
  exercise = signal('');
  reps = signal('');
  weight = signal('');
  hint = signal(false);
  showXp = signal(true);
  xp = signal(0);
  gain = signal(0);
  level = computed(() => levelFor(this.xp()));
  open = signal<string | null>(null);
  private all = signal<WorkoutSet[]>([]);
  private todayKey = () => dayKey(this.deps.now());

  names = computed(() => exerciseNames(this.all()));
  today = computed(() => groupByExercise(this.all().filter(s => s.dayKey === this.todayKey()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))));
  sessions = computed(() => pastSessions(this.all(), this.todayKey()));
  previous = computed(() => (this.exercise().trim() ? lastTime(this.all(), this.exercise(), this.todayKey()) : null));

  async ngOnInit() {
    this.showXp.set((await this.deps.db.getSettings()).showXp);
    await this.refresh();
  }
  private async refresh() {
    this.all.set(await this.deps.db.listSets('0000-01-01', '9999-12-31'));
    this.xp.set(totalXp(await this.deps.db.listXp('0000-01-01', '9999-12-31')));
  }

  format = formatSet;
  label = dayLabel;
  describe(sets: WorkoutSet[]) { return sets.map(formatSet).join(', '); }
  detail(key: string) { return groupByExercise(this.all().filter(s => s.dayKey === key).sort((a, b) => a.createdAt.localeCompare(b.createdAt))); }
  toggle(key: string) { this.open.update(o => (o === key ? null : key)); }

  private busy = false;
  async add() {
    if (this.busy) return;
    const p = parseSetInput(this.exercise(), this.reps(), this.weight());
    if (!p) { this.hint.set(true); return; }
    this.hint.set(false);
    this.busy = true;
    try {
      await saveSet(this.deps, p);
      this.gain.set(await awardForSet(this.deps));
      this.reps.set('');
      await this.refresh();
    } finally { this.busy = false; }
  }

  async remove(id: string) {
    await this.deps.db.deleteSet(id);
    await this.refresh();
  }
}
