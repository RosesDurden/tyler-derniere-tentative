import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DEPS } from '../../core/deps';
import { CATEGORIES, CategoryId, Recipe, RECIPES, forPortions, recipesFor } from '../../core/recipes';
import { DEFAULT_PORTIONS, MAX_PORTIONS, MIN_PORTIONS } from '../../core/cooking';
import { findRecipe, randomRecipe } from '../../core/recipes-gen';
import { portionText } from '../../core/meals/portion';
import { estimateAndStore, saveMeal } from '../../core/meals/estimate';
import { awardForMeal } from '../../core/xp/xp';

type Tab = CategoryId | 'favoris';

@Component({
  selector: 'app-recettes',
  template: `
    <main class="screen recettes">
      <a href="#/">← Accueil</a>
      <h1>Recettes</h1>
      <p class="note">Des idées végétariennes, pas des règles : tu choisis ce qui te plaît, et tu manges à ta faim.</p>
      <p><a id="plan-link" href="#/plan">Une journée d'idées</a> · <a id="wish-link" href="#/frigo">Une recette sur mesure (avec mes ingrédients)</a></p>
      <div class="chips" role="group" aria-label="Moment du repas">
        @for (c of categories; track c.id) {
          <button type="button" class="cat-choice" [attr.data-id]="c.id" [attr.aria-pressed]="cat() === c.id" (click)="choose(c.id)">{{ c.label }}</button>
        }
        <button type="button" class="cat-choice" data-id="favoris" [attr.aria-pressed]="cat() === 'favoris'" (click)="choose('favoris')">★ Favoris</button>
      </div>
      @if (cat() === 'favoris' && list().length === 0) {
        <p class="note">Aucun favori pour l'instant : touche l'étoile ☆ à côté d'une recette pour la retrouver ici.</p>
      }
      @for (r of list(); track r.id) {
        <div class="recipe-row">
          <button type="button" class="recipe-head" [attr.aria-expanded]="open() === r.id" (click)="toggle(r.id)">
            {{ r.title }}<small>{{ r.minutes }} min</small>
          </button>
          <button type="button" class="fav-star" [attr.aria-pressed]="isFav(r.id)" [attr.aria-label]="(isFav(r.id) ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + r.title" (click)="toggleFav(r.id)">{{ isFav(r.id) ? '★' : '☆' }}</button>
        </div>
        @if (open() === r.id) {
          <div class="recipe-body">
            <p class="serves note">Pour {{ portions() }} portion{{ portions() > 1 ? 's' : '' }}{{ portions() === 4 ? ' (2 personnes × 2 repas)' : '' }}.</p>
            <div class="portions" role="group" aria-label="Nombre de portions">
              <button type="button" class="portions-less" aria-label="Une portion de moins" [disabled]="portions() <= min" (click)="setPortions(portions() - 1)">−</button>
              <span class="portions-n" aria-live="polite">{{ portions() }}</span>
              <button type="button" class="portions-more" aria-label="Une portion de plus" [disabled]="portions() >= max" (click)="setPortions(portions() + 1)">+</button>
            </div>
            <h3>Ingrédients</h3>
            <ul class="ingredients">@for (i of scaled(r).ingredients; track i) { <li>{{ i }}</li> }</ul>
            <h3>Matériel</h3>
            <p class="equipment">{{ r.equipment.join(', ') }}.</p>
            <h3>Étapes, pas à pas</h3>
            <ol class="steps">@for (s of scaled(r).steps; track s) { <li>{{ s }}</li> }</ol>
            <h3>Ce que ça apporte</h3>
            <p class="contains">{{ r.contains }}</p>
            @if (r.tip) { <p class="note">{{ r.tip }}</p> }
            <button type="button" class="log-meal" (click)="logMeal(r)">J'ai mangé ça</button>
            @if (logged() === r.id) { <p id="logged" role="status" class="note">Ajouté aux repas d'aujourd'hui.</p> }
          </div>
        }
      }
      @if (cat() !== 'favoris') {
        <button id="more-ideas" type="button" (click)="more()">Plus d'idées</button>
      }
    </main>
  `,
})
export class RecettesComponent implements OnInit {
  private deps = inject(DEPS);
  private route = inject(ActivatedRoute, { optional: true });
  categories = CATEGORIES;
  cat = signal<Tab>('petit-dejeuner');
  open = signal<string | null>(null);
  favorites = signal<string[]>([]);
  logged = signal<string | null>(null);
  portions = signal(DEFAULT_PORTIONS);
  min = MIN_PORTIONS;
  max = MAX_PORTIONS;
  scaled(r: Recipe) { return forPortions(r, this.portions()); }
  setPortions(n: number) { this.portions.set(Math.min(MAX_PORTIONS, Math.max(MIN_PORTIONS, n))); }
  extra = signal<Recipe[]>([]);
  list = computed<Recipe[]>(() => {
    const c = this.cat();
    if (c === 'favoris') return this.favorites().map(findRecipe).filter((r): r is Recipe => r !== null);
    return [...recipesFor(c), ...this.extra()];
  });

  async ngOnInit() {
    this.favorites.set((await this.deps.db.getSettings()).favorites);
    const id = this.route?.snapshot.queryParamMap.get('open');
    const r = id ? findRecipe(id) : null;
    if (r) {
      this.cat.set(r.category);
      if (!RECIPES.some(x => x.id === r.id)) this.extra.set([r]);
      this.open.set(r.id);
    }
  }

  choose(c: Tab) { this.cat.set(c); this.open.set(null); this.extra.set([]); }
  toggle(id: string) { this.open.update(o => (o === id ? null : id)); }
  isFav(id: string) { return this.favorites().includes(id); }

  async toggleFav(id: string) {
    const next = this.isFav(id) ? this.favorites().filter(x => x !== id) : [...this.favorites(), id];
    this.favorites.set(next);
    await this.deps.db.saveSettings({ favorites: next });
  }

  /** Ajoute la recette aux repas du jour, sans chiffres ; l'XP part en silence comme pour un repas noté. */
  async logMeal(r: Recipe) {
    const meal = await saveMeal(this.deps, portionText(r.title), null, { recipeId: r.id });
    await awardForMeal(this.deps);
    this.logged.set(r.id);
    void estimateAndStore(this.deps, meal);
  }

  more() {
    const c = this.cat();
    if (c === 'favoris') return;
    const have = new Set([...recipesFor(c), ...this.extra()].map(r => r.id));
    const fresh: Recipe[] = [];
    for (let guard = 0; fresh.length < 4 && guard < 40; guard++) {
      const r = randomRecipe(c, null);
      if (!have.has(r.id) && RECIPES.every(x => x.id !== r.id) && !fresh.some(x => x.id === r.id)) fresh.push(r);
    }
    this.extra.update(e => [...e, ...fresh]);
  }
}
