import { Component, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { Idea, MacroGoal, ideaFromWish, kcalRangeOf } from '../../core/pantry';
import { kcalOfMacros, estimateAndStore, saveMeal } from '../../core/meals/estimate';
import { portionText } from '../../core/meals/portion';
import { macrosText } from '../../core/meals/totals';
import { awardForMeal } from '../../core/xp/xp';
import { failText } from '../meals/meals.component';

const gram = (v: string): number | undefined => { const n = Number(v.trim().replace(',', '.')); return v.trim() !== '' && Number.isFinite(n) && n > 0 && n <= 500 ? Math.round(n) : undefined; };

/** Générateur de recette sur mesure : une demande libre + un objectif de macros facultatif, pour une personne. */
@Component({
  selector: 'app-recipe-wish',
  template: `
    <section id="wish-box" class="today-card" aria-label="Créer une recette">
      <h2>Créer une recette</h2>
      <label>Ce que tu aimerais, avec quoi
        <textarea #wish id="wish" rows="2" maxlength="600" placeholder="Ex. : des pancakes à la banane, ou un smoothie avec ananas et beurre de cacahuète"></textarea>
      </label>
      <p class="panel-label">Objectif par portion (facultatif)</p>
      <div class="goal-row">
        <label>Glucides <input #carbs id="goal-carbs" type="text" inputmode="numeric" placeholder="g" aria-label="Glucides en grammes" /></label>
        <label>Protéines <input #protein id="goal-protein" type="text" inputmode="numeric" placeholder="g" aria-label="Protéines en grammes" /></label>
        <label>Lipides <input #fat id="goal-fat" type="text" inputmode="numeric" placeholder="g" aria-label="Lipides en grammes" /></label>
      </div>
      <button id="wish-go" type="button" [disabled]="busy()" (click)="go(wish.value, carbs.value, protein.value, fat.value)">Me proposer une recette</button>
      <p class="note">Les quantités sont toujours pour une personne.</p>
      @if (hint()) { <p id="wish-hint" role="status" class="note">{{ hint() }}</p> }
      @for (i of ideas(); track i.title) {
        <article class="idea">
          <h3>{{ i.title }} <small>{{ i.minutes }} min</small></h3>
          <p class="note">Pour {{ i.portions }} personne{{ i.portions > 1 ? 's' : '' }}.</p>
          @if (i.macros) {
            <p class="meal-chips">
              <span class="chip kcal">≈ {{ kcal(i) }} kcal</span>
              <span class="chip carbs">Gluc. {{ i.macros.carbs }} g</span>
              <span class="chip prot">Prot. {{ i.macros.protein }} g</span>
              <span class="chip fat">Lip. {{ i.macros.fat }} g</span>
            </p>
            @if (goalNote()) { <p id="goal-note" class="note">{{ goalNote() }}</p> }
          }
          <h4>Ingrédients</h4>
          <ul class="ingredients">@for (g of i.ingredients; track g.name) { <li>{{ g.qty ? g.qty + ' · ' : '' }}{{ g.name }}</li> }</ul>
          @if (i.missing.length) { <p class="missing"><strong>À acheter :</strong> {{ i.missing.join(', ') }}.</p> }
          @if (i.equipment.length) { <h4>Matériel</h4><p>{{ i.equipment.join(', ') }}.</p> }
          <h4>Étapes, pas à pas</h4>
          <ol class="steps">@for (s of i.steps; track s) { <li>{{ s }}</li> }</ol>
          <button type="button" class="log-idea" (click)="log(i)">J'ai mangé ça</button>
          @if (logged() === i.title) { <p class="note" role="status">Ajouté aux repas d'aujourd'hui.</p> }
        </article>
      }
    </section>
  `,
})
export class RecipeWishComponent {
  private deps = inject(DEPS);
  busy = signal(false);
  hint = signal('');
  ideas = signal<Idea[]>([]);
  logged = signal<string | null>(null);
  goalNote = signal('');
  private goal: MacroGoal = {};
  kcal = (i: Idea) => (i.macros ? kcalOfMacros(i.macros) : 0);

  async go(text: string, carbs: string, protein: string, fat: string) {
    if (!text.trim()) { this.hint.set("Écris d'abord ce que tu aimerais, par exemple « des pancakes à la banane »."); return; }
    this.goal = { carbs: gram(carbs), protein: gram(protein), fat: gram(fat) };
    this.busy.set(true); this.hint.set(''); this.ideas.set([]); this.goalNote.set('');
    const r = await ideaFromWish(this.deps, text, this.goal);
    this.busy.set(false);
    if (!r.ok) { this.hint.set(r.reason === 'invalid' ? "Je n'ai pas pu lire la recette proposée : réessaie." : failText(r)); return; }
    this.ideas.set(r.ideas);
    this.goalNote.set(this.compare(r.ideas[0]));
  }

  /** Écart entre l'objectif demandé et la recette (par macro demandée), sans jugement. */
  private compare(i: Idea): string {
    if (!i.macros) return '';
    const rows: [string, number | undefined, number][] = [['glucides', this.goal.carbs, i.macros.carbs], ['protéines', this.goal.protein, i.macros.protein], ['lipides', this.goal.fat, i.macros.fat]];
    const asked = rows.filter(([, want]) => want !== undefined) as [string, number, number][];
    if (!asked.length) return '';
    const far = asked.filter(([, want, got]) => Math.abs(got - want) > Math.max(5, want * 0.15));
    return far.length ? `Objectif : ${asked.map(([n, w]) => `${n} ${w} g`).join(', ')}. Un peu éloigné pour ${far.map(([n]) => n).join(', ')} : relance pour une autre proposition.` : `Objectif atteint (à peu près) : ${asked.map(([n, w]) => `${n} ${w} g`).join(', ')}.`;
  }

  async log(i: Idea) {
    const est = i.macros ? { ...kcalRangeOf(i.macros), macros: i.macros } : null;
    const meal = await saveMeal(this.deps, portionText(i.title), est);
    await awardForMeal(this.deps);
    this.logged.set(i.title);
    if (!est) void estimateAndStore(this.deps, meal);
  }
  macrosText = macrosText;
}
