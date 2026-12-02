import { Component, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { buildWeeklyReview } from '../../core/review/weekly';

/** Bilan des 7 derniers jours, seulement quand la personne le demande. */
@Component({
  selector: 'app-bilan',
  template: `
    <main class="screen bilan">
      <a href="#/">← Accueil</a>
      <h1>Bilan de la semaine</h1>
      <p class="note">Quand tu veux, et seulement si tu veux.</p>
      <p class="note">Pour écrire le bilan, ce que tu as noté (sans les repas) est envoyé au coach en ligne.</p>
      <button id="show-review" type="button" (click)="show()">Voir le bilan</button>
      @if (waiting()) { <p id="reviewing" role="status">Je prépare ça…</p> }
      @if (text(); as t) { <p id="review" class="review-text" aria-live="polite">{{ t }}</p> }
    </main>
  `,
})
export class BilanComponent {
  private deps = inject(DEPS);
  text = signal('');
  waiting = signal(false);

  async show() {
    if (this.waiting()) return;
    this.waiting.set(true);
    try { this.text.set((await buildWeeklyReview(this.deps)).text); } finally { this.waiting.set(false); }
  }
}
