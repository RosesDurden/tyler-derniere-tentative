import { Component } from '@angular/core';
import { PROGRAMS, findExercise } from '../../core/workout/library';

@Component({
  selector: 'app-programme',
  template: `
    <main class="screen programme">
      <a href="#/muscu">← Muscu</a>
      <h1>Programme</h1>
      <p class="note">Deux séances à alterner, quand ça te va. Aucun jour imposé : une séance faite, c'est une séance faite.</p>
      @for (s of sessions; track s.id) {
        <section class="program-session">
          <h2>{{ s.name }}</h2>
          <ul>
            @for (x of s.exercises; track x.id) {
              <li>
                <strong>{{ name(x.id) }}</strong> · {{ x.target }}<br />
                <a class="tech-link" [href]="'#/exercices?open=' + x.id">Technique</a> ·
                <a class="log-link" [href]="'#/muscu?exo=' + enc(name(x.id))">Noter une série</a>
              </li>
            }
          </ul>
        </section>
      }
      <section class="program-tips">
        <h2>Bon à savoir</h2>
        <ul>
          <li>Garde 2 ou 3 répétitions « en réserve » : tu pourrais en faire encore un peu.</li>
          <li>Repos de 1 min 30 à 2 min entre les séries ; un échauffement léger avant de commencer.</li>
          <li>Les progrès viennent de la régularité, de bons repas et de bonnes nuits. Ça prend des mois, et c'est normal.</li>
          <li>Pour l'alimentation, un·e diététicien·ne ou ton médecin est la bonne personne à qui demander.</li>
          <li>Douleur vive : tu arrêtes et tu en parles à un professionnel de santé.</li>
        </ul>
      </section>
    </main>
  `,
})
export class ProgrammeComponent {
  sessions = PROGRAMS;
  name = (id: string) => findExercise(id)?.name ?? id;
  enc = encodeURIComponent;
}
