import { Component, computed, signal } from '@angular/core';
import { CATEGORIES, CategoryId, recipesFor } from '../../core/recipes';

@Component({
  selector: 'app-recettes',
  template: `
    <main class="screen recettes">
      <a href="#/">← Accueil</a>
      <h1>Recettes</h1>
      <p class="note">Des idées végétariennes, pas des règles : tu choisis ce qui te plaît, et tu manges à ta faim.</p>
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
  choose(c: CategoryId) { this.cat.set(c); this.open.set(null); }
  toggle(id: string) { this.open.update(o => (o === id ? null : id)); }
}
