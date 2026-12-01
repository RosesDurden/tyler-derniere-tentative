import { Component, OnInit, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';

export function reminderSteps(time: string | null): string[] {
  const t = time ?? "l'heure de ton choix";
  return [
    "Ouvre l'app Raccourcis sur ton iPhone.",
    "Touche l'onglet Automatisation, puis « Nouvelle automatisation ».",
    `Choisis « Heure de la journée », règle ${t}, et « Tous les jours ».`,
    "Ajoute l'action « Afficher la notification » avec un texte doux, par exemple : « Je suis là ce soir. »",
    'Désactive « Demander avant d\'exécuter », puis enregistre.',
    "Pour ouvrir Compagnon, touche l'icône de l'app installée sur l'écran d'accueil (toucher la notification ouvre Raccourcis).",
  ];
}

@Component({
  selector: 'app-reminder',
  template: `
    <main class="screen reminder">
      <a href="#/reglages">← Réglages</a>
      <h1>Rappel du soir</h1>
      <ol>
        @for (s of steps(); track $index) { <li>{{ s }}</li> }
      </ol>
    </main>
  `,
})
export class ReminderComponent implements OnInit {
  private deps = inject(DEPS);
  steps = signal<string[]>(reminderSteps(null));
  async ngOnInit() { this.steps.set(reminderSteps((await this.deps.db.getSettings()).reminderTime)); }
}
