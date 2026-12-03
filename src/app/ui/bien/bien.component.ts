import { Component, OnInit, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { Win } from '../../core/types';
import { parseWinText, saveWin } from '../../core/wins/wins';
import { awardForWin } from '../../core/xp/xp';

/** Un carnet de ce qui va bien. Pas de compteur, pas de série : on note quand on veut, ou jamais. */
@Component({
  selector: 'app-bien',
  template: `
    <main class="screen bien">
      <a href="#/">← Accueil</a>
      <h1>Ce qui va bien</h1>
      <textarea #box id="win-text" aria-label="Une chose qui s'est bien passée" rows="3" maxlength="280"
                placeholder="Une chose qui s'est bien passée, même toute petite"
                [value]="text()" (input)="text.set($any($event.target).value)"></textarea>
      <button id="add-win" type="button" (click)="add(box)">Noter</button>
      <p class="note">Quand tu parles au coach, tes dernières notes lui sont envoyées en ligne pour qu'il te connaisse mieux. Tu peux les supprimer à tout moment.</p>

      <section id="win-list">
        @for (w of wins(); track w.id) {
          <p class="win-item">{{ w.text }} <button type="button" class="delete-win" [attr.aria-label]="'Supprimer : ' + w.text" (click)="remove(w.id)">Supprimer</button></p>
        }
      </section>
    </main>
  `,
})
export class BienComponent implements OnInit {
  private deps = inject(DEPS);
  text = signal('');
  wins = signal<Win[]>([]);

  async ngOnInit() { await this.refresh(); }
  private async refresh() { this.wins.set(await this.deps.db.listRecentWins(100)); }

  private busy = false;
  async add(box: HTMLTextAreaElement) {
    const t = parseWinText(this.text());
    if (!t || this.busy) return;
    this.busy = true;
    try {
      await saveWin(this.deps, t);
      await awardForWin(this.deps); // en silence : aucun chiffre sur cet écran
      this.text.set(''); box.value = '';
      await this.refresh();
    } finally { this.busy = false; }
  }

  async remove(id: string) {
    await this.deps.db.deleteWin(id);
    await this.refresh();
  }
}
