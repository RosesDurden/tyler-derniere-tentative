import { Component, computed, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { dayKey } from '../../core/dates';
import { planFor } from '../../core/plan';

@Component({
  selector: 'app-plan',
  template: `
    <main class="screen plan">
      <a href="#/recettes">← Recettes</a>
      <h1>Une journée d'idées</h1>
      <section id="plan-scope" class="note">
        <p>Des idées de repas réguliers pour la journée, avec des recettes végétariennes. Il n'y a ni total de calories, ni quantité à atteindre, ni objectif : c'est volontaire.</p>
        <p>Un objectif calorique ou des macros sur mesure, c'est le travail d'un·e diététicien·ne ou d'un médecin qui te connaît : c'est la bonne personne pour ça.</p>
      </section>
      <label><input id="sport" type="checkbox" [checked]="sport()" (change)="sport.set($any($event.target).checked)" /> Je fais du sport aujourd'hui</label>
      <label><input id="sortie" type="checkbox" [checked]="sortie()" (change)="sortie.set($any($event.target).checked)" /> Je sors ce soir</label>
      @for (s of slots(); track s.slot) {
        <section class="plan-slot" [attr.data-slot]="s.slot">
          <h2>{{ s.label }}</h2>
          @if (s.recipe) {
            <a class="recipe-link" [href]="'#/recettes?cat=' + s.recipe.category + '&open=' + s.recipe.id">{{ s.recipe.title }}</a>
            <small>{{ s.recipe.minutes }} min</small>
          } @else {
            <p id="sortie-note" role="status">{{ s.note }}</p>
          }
        </section>
      }
      <button id="another-plan" type="button" (click)="offset.update(o => o + 1)">Une autre journée</button>
    </main>
  `,
})
export class PlanComponent {
  private deps = inject(DEPS);
  sport = signal(false);
  sortie = signal(false);
  offset = signal(0);
  slots = computed(() => planFor(dayKey(this.deps.now()), this.offset(), { sport: this.sport(), sortie: this.sortie() }));
}
