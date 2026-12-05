import { Component, OnInit, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { fileToJpegBase64 } from '../../core/meals/photo';
import { Idea, ideaFromWish, identifyPantry, loadPantry, mergeNames, savePantry, suggestIdeas } from '../../core/pantry';
import { portionText } from '../../core/meals/portion';
import { estimateAndStore, saveMeal } from '../../core/meals/estimate';
import { awardForMeal } from '../../core/xp/xp';
import { failText } from '../meals/meals.component';

interface Row { name: string; keep: boolean }

@Component({
  selector: 'app-frigo',
  template: `
    <main class="screen frigo">
      <a href="#/">← Accueil</a>
      <h1>Frigo, cellier, placard</h1>
      <p class="note">Photographie ce que tu as (plusieurs photos possibles : frigo, cellier, placard). Je repère les aliments, tu corriges, puis je te propose des recettes végétariennes pour 4 portions. Les photos ne sont pas conservées.</p>
      <section id="wish-box">
        <h2>Une envie précise ?</h2>
        <label>Dis-moi ce que tu veux et avec quoi
          <textarea #wish id="wish" rows="3" maxlength="600" placeholder="Ex. : j'aimerais me faire un smoothie avec ananas et beurre de cacahuète"></textarea>
        </label>
        <button id="wish-go" type="button" [disabled]="busy()" (click)="fromWish(wish.value)">Me proposer une recette</button>
      </section>
      <h2>Ou à partir de ce que j'ai</h2>
      <div class="actions">
        <button id="pantry-take" type="button" (click)="cam.click()">Prendre une photo</button>
        <button id="pantry-pick" type="button" (click)="lib.click()">Choisir une photo</button>
      </div>
      <input #cam id="pantry-file" type="file" accept="image/*" capture="environment" hidden (change)="onFile($any($event.target))" />
      <input #lib id="pantry-library" type="file" accept="image/*" multiple hidden (change)="onFile($any($event.target))" />
      @if (busy()) { <p id="pantry-wait" role="status" class="note">Je regarde la photo…</p> }
      @if (hint()) { <p id="pantry-hint" role="status" class="note">{{ hint() }}</p> }
      <section id="pantry-list">
        <h2>Ce que j'ai à la maison</h2>
        @if (rows().length === 0) { <p class="note">Rien pour l'instant : ajoute une photo ou écris des aliments ci-dessous.</p> }
        <ul class="pantry-items">
          @for (r of rows(); track r.name) {
            <li><label><input type="checkbox" class="pantry-keep" [checked]="r.keep" (change)="toggle(r.name)" /> {{ r.name }}</label></li>
          }
        </ul>
        <label>Ajouter à la main (séparés par des virgules)
          <input #add id="pantry-add" type="text" />
        </label>
        <button id="pantry-add-btn" type="button" (click)="addText(add.value); add.value=''">Ajouter</button>
        <p class="note">Décoche ce qui est mal reconnu ou qui n'est plus là.</p>
      </section>
      <button id="pantry-suggest" type="button" [disabled]="kept().length === 0 || busy()" (click)="suggest()">Proposer des recettes</button>
      @for (i of ideas(); track i.title) {
        <article class="idea">
          <h3>{{ i.title }} <small>{{ i.minutes }} min</small></h3>
          <p class="note">Pour {{ i.portions }} portion{{ i.portions > 1 ? 's' : '' }}{{ i.portions === 4 ? ' (2 personnes × 2 repas)' : '' }}.</p>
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
    </main>
  `,
})
export class FrigoComponent implements OnInit {
  private deps = inject(DEPS);
  rows = signal<Row[]>([]);
  busy = signal(false);
  hint = signal('');
  ideas = signal<Idea[]>([]);
  logged = signal<string | null>(null);
  /** Remplaçable dans les tests. */
  readPhoto: (f: Blob) => Promise<string> = fileToJpegBase64;

  ngOnInit() { this.rows.set(loadPantry().map(name => ({ name, keep: true }))); }
  kept() { return this.rows().filter(r => r.keep).map(r => r.name); }
  private persist() { savePantry(this.kept()); }
  toggle(name: string) { this.rows.update(rs => rs.map(r => (r.name === name ? { ...r, keep: !r.keep } : r))); this.persist(); }
  addNames(names: string[]) {
    const all = mergeNames(this.rows().map(r => r.name), names);
    const off = new Set(this.rows().filter(r => !r.keep).map(r => r.name.toLowerCase()));
    this.rows.set(all.map(name => ({ name, keep: !off.has(name.toLowerCase()) })));
    this.persist();
  }
  addText(v: string) { this.addNames(v.split(/[,;\n]/).map(x => x.trim()).filter(Boolean)); }

  async onFile(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []); input.value = '';
    if (!files.length) return;
    this.busy.set(true); this.hint.set('');
    let found = 0, error = '';
    for (const f of files) {
      let r;
      try { r = await identifyPantry(this.deps, await this.readPhoto(f)); } catch { r = { ok: false as const, reason: 'invalid' as const }; }
      if (r.ok) { found += r.foods.length; this.addNames(r.foods); }
      else error = r.reason === 'invalid' ? "Je n'ai pas pu lire la réponse pour une photo." : failText(r);
    }
    this.busy.set(false);
    this.hint.set(error || (found ? '' : "Je n'ai rien reconnu sur la photo."));
  }

  async suggest() {
    this.busy.set(true); this.hint.set(''); this.ideas.set([]);
    const r = await suggestIdeas(this.deps, this.kept());
    this.busy.set(false);
    if (r.ok) this.ideas.set(r.ideas);
    else this.hint.set(r.reason === 'invalid' ? "Je n'ai pas pu lire les recettes proposées : réessaie." : failText(r));
  }

  async fromWish(text: string) {
    if (!text.trim()) { this.hint.set("Écris d'abord ce que tu aimerais, par exemple « un smoothie avec ananas et beurre de cacahuète »."); return; }
    this.busy.set(true); this.hint.set(''); this.ideas.set([]);
    const r = await ideaFromWish(this.deps, text);
    this.busy.set(false);
    if (r.ok) this.ideas.set(r.ideas);
    else this.hint.set(r.reason === 'invalid' ? "Je n'ai pas pu lire la recette proposée : réessaie." : failText(r));
  }

  async log(i: Idea) {
    const meal = await saveMeal(this.deps, portionText(i.title), null, {});
    await awardForMeal(this.deps);
    this.logged.set(i.title);
    void estimateAndStore(this.deps, meal);
  }
}
