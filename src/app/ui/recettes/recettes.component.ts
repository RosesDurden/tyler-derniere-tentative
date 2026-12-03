import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CATEGORIES, CategoryId, RECIPES, recipesFor } from '../../core/recipes';

@Component({
  selector: 'app-recettes',
  template: `
    <main class="screen recettes">
      <a href="#/">← Accueil</a>
      <h1>Recettes</h1>
      <p class="note">Des idées végétariennes, pas des règles : tu choisis ce qui te plaît, et tu manges à ta faim.</p>
      <p><a id="plan-link" href="#/plan">Une journée d'idées</a></p>
      <div class="chips" role="group" aria-label="Moment du repas">
        @for (c of categories; track c.id) {
          <button type="button" class="cat-choice" [attr.data-id]="c.id" [attr.aria-pressed]="cat() === c.id" (click)="choose(c.id)">{{ c.label }}</button>
        }
      </div>
      @for (r of list(); track r.id) {
        <button type="button" class="recipe-head" [attr.aria-expanded]="open() === r.id" (click)="toggle(r.id)">
          {{ r.title }}<small>{{ r.minutes }} min</small>
        </button>
        @if (open() === r.id) {
          <div class="recipe-body">
            <h3>Ingrédients</h3>
            <ul class="ingredients">@for (i of r.ingredients; track i) { <li>{{ i }}</li> }</ul>
            <h3>Étapes</h3>
            <ol class="steps">@for (s of r.steps; track s) { <li>{{ s }}</li> }</ol>
            <h3>Ce que ça apporte</h3>
            <p class="contains">{{ r.contains }}</p>
            @if (r.tip) { <p class="note">{{ r.tip }}</p> }
          </div>
        }
      }
    </main>
  `,
})
export class RecettesComponent {
  categories = CATEGORIES;
  cat = signal<CategoryId>('petit-dejeuner');
  open = signal<string | null>(null);
  list = computed(() => recipesFor(this.cat()));
  constructor() {
    const q = inject(ActivatedRoute, { optional: true })?.snapshot.queryParamMap;
    const open = q?.get('open');
    const r = RECIPES.find(x => x.id === open);
    if (r) { this.cat.set(r.category); this.open.set(r.id); }
  }
  choose(c: CategoryId) { this.cat.set(c); this.open.set(null); }
  toggle(id: string) { this.open.update(o => (o === id ? null : id)); }
}
