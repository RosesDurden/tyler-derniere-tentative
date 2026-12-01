import { Component } from '@angular/core';
import { CRISIS_RESOURCE } from '../../core/coach/guardrails';

@Component({
  selector: 'app-help-card',
  template: `
    <aside class="help-card" aria-label="Aide">
      <p>Si tu penses à te faire du mal, tu peux appeler le <a href="tel:3114">{{ r.phone }}</a> :
        {{ r.label }}. Tu peux aussi en parler à une personne de confiance.</p>
    </aside>
  `,
})
export class HelpCardComponent { r = CRISIS_RESOURCE; }
