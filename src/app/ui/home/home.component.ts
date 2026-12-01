import { Component } from '@angular/core';

@Component({
  selector: 'app-home',
  template: `
    <main class="screen home">
      <a id="help-tonight" class="big-button" href="#/coach">Ça ne va pas ce soir</a>
      <nav class="footer-links">
        <a href="#/repas">Repas</a>
        <a href="#/semaine">Semaine</a>
        <a href="#/reglages">Réglages</a>
      </nav>
    </main>
  `,
})
export class HomeComponent {}
