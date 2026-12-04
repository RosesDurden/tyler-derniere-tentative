import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { dayKey } from '../../core/dates';
import { planFor, PlanSlot, SlotId } from '../../core/plan';
import { Recipe } from '../../core/recipes';
import { randomRecipe } from '../../core/recipes-gen';
import { portionText } from '../../core/meals/portion';
import { estimateAndStore, saveMeal } from '../../core/meals/estimate';
import { awardForMeal } from '../../core/xp/xp';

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
            <div class="plan-actions">
              <button type="button" class="log-meal" [attr.aria-label]="'Ajouter aux repas du jour : ' + s.recipe.title" (click)="logMeal(s.recipe)">J'ai mangé ça</button>
              <button type="button" class="swap" [attr.aria-label]="'Remplacer : ' + s.recipe.title" (click)="swap(s)">Remplacer</button>
              <button type="button" class="fav-star" [attr.aria-pressed]="isFav(s.recipe.id)" [attr.aria-label]="(isFav(s.recipe.id) ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + s.recipe.title" (click)="toggleFav(s.recipe.id)">{{ isFav(s.recipe.id) ? '★' : '☆' }}</button>
            </div>
          } @else {
            <p id="sortie-note" role="status">{{ s.note }}</p>
          }
        </section>
      }
      @if (logged()) { <p id="logged" role="status" class="note">Ajouté aux repas d'aujourd'hui : {{ logged() }}.</p> }
      <button id="another-plan" type="button" (click)="newDay()">Une autre journée</button>
    </main>
  `,
})
export class PlanComponent implements OnInit {
  private deps = inject(DEPS);
  sport = signal(false);
  sortie = signal(false);
  offset = signal(0);
  overrides = signal<Partial<Record<SlotId, Recipe>>>({});
  favorites = signal<string[]>([]);
  logged = signal('');
  slots = computed<PlanSlot[]>(() =>
    planFor(dayKey(this.deps.now()), this.offset(), { sport: this.sport(), sortie: this.sortie() })
      .map(s => (this.overrides()[s.slot] && s.recipe ? { ...s, recipe: this.overrides()[s.slot]! } : s)));

  async ngOnInit() { this.favorites.set((await this.deps.db.getSettings()).favorites); }

  newDay() { this.offset.update(o => o + 1); this.overrides.set({}); }
  swap(s: PlanSlot) {
    if (!s.recipe) return;
    const r = randomRecipe(s.recipe.category, s.recipe.id);
    this.overrides.update(o => ({ ...o, [s.slot]: r }));
  }
  async logMeal(r: Recipe) {
    const meal = await saveMeal(this.deps, portionText(r.title), null, { recipeId: r.id });
    await awardForMeal(this.deps);
    this.logged.set(r.title);
    void estimateAndStore(this.deps, meal);
  }
  isFav(id: string) { return this.favorites().includes(id); }
  async toggleFav(id: string) {
    const next = this.isFav(id) ? this.favorites().filter(x => x !== id) : [...this.favorites(), id];
    this.favorites.set(next);
    await this.deps.db.saveSettings({ favorites: next });
  }
}
