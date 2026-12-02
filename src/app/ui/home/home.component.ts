import { Component } from '@angular/core';

@Component({
  selector: 'app-home',
  template: `
    <main class="screen home">
      <a id="help-tonight" class="big-button" href="#/coach">Ça ne va pas ce soir</a>
      <nav class="footer-links">
        <a href="#/repas">Repas</a>
        <a href="#/muscu">Muscu</a>
        <a href="#/bien">Ce qui va bien</a>
        <a href="#/bilan">Bilan</a>
        <a href="#/semaine">Semaine</a>
        <a href="#/reglages">Réglages</a>
        <a id="need-help-now" class="quiet" href="tel:3114">Besoin d'aide maintenant</a>
      </nav>
    </main>
  `,
})
export class HomeComponent {}
