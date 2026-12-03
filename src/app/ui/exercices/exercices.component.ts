import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EXERCISES, findExercise } from '../../core/workout/library';

@Component({
  selector: 'app-exercices',
  template: `
    <main class="screen exercices">
      <a href="#/muscu">← Muscu</a>
      <h1>Exercices</h1>
      <p class="note">Des repères de technique. Si une douleur vive apparaît, tu arrêtes, et tu peux en parler à un professionnel.</p>
      @for (e of list; track e.id) {
        <button type="button" class="exo-head" [attr.aria-expanded]="open() === e.id" (click)="toggle(e.id)">
          {{ e.name }}<small>{{ e.muscles }}</small>
        </button>
        @if (open() === e.id) {
          <div class="exo-body">
            <ul>@for (c of e.cues; track c) { <li>{{ c }}</li> }</ul>
            <p class="exo-mistake"><strong>Erreur fréquente :</strong> {{ e.mistake }}</p>
            <a class="log-link" [href]="'#/muscu?exo=' + enc(e.name)">Noter une série</a>
          </div>
        }
      }
    </main>
  `,
})
export class ExercicesComponent {
  list = EXERCISES;
  open = signal<string | null>(null);
  constructor() {
    const q = inject(ActivatedRoute, { optional: true })?.snapshot.queryParamMap.get('open');
    if (q && findExercise(q)) this.open.set(q);
  }
  toggle(id: string) { this.open.update(o => (o === id ? null : id)); }
  enc = encodeURIComponent;
}
