import { Component, computed, signal } from '@angular/core';
import { AMBIANCES, OCCASIONS, outfitFor, shopLinks } from '../../core/style';

@Component({
  selector: 'app-tenues',
  template: `
    <main class="screen tenues">
      <a href="#/">← Accueil</a>
      <h1>Tenues</h1>
      <p class="note">Des idées selon l'occasion et l'ambiance, pour se sentir bien dedans. Aucune mesure, aucune case à remplir sur toi.</p>
      <div class="chips" role="group" aria-label="Occasion">
        @for (o of occasions; track o.id) {
          <button type="button" class="occasion-choice" [attr.data-id]="o.id" [attr.aria-pressed]="occasion() === o.id" (click)="occasion.set(o.id)">{{ o.label }}</button>
        }
      </div>
      <div class="chips" role="group" aria-label="Ambiance">
        @for (a of ambiances; track a.id) {
          <button type="button" class="ambiance-choice" [attr.data-id]="a.id" [attr.aria-pressed]="ambiance() === a.id" (click)="ambiance.set(a.id)">{{ a.label }}</button>
        }
      </div>
      <section class="outfit">
        <h2 id="outfit-title">{{ outfit().title }}</h2>
        <p class="note">{{ outfit().note }}</p>
        <ul>
          @for (p of outfit().pieces; track p.model) {
            <li>
              <strong>{{ p.model }}</strong> <small>({{ p.name }})</small><br />
              @for (l of links(p.model); track l.url) {
                <a class="shop-link" [href]="l.url" target="_blank" rel="noopener noreferrer">{{ l.label }}</a>{{ ' ' }}
              }
            </li>
          }
        </ul>
      </section>
      <p class="note">Ce sont des modèles connus, mais je ne vérifie ni leur disponibilité ni leur prix. Les liens ouvrent une recherche sur un autre site ; rien n'est acheté ni envoyé d'ici. Prends le temps, ou pas du tout : porter ce qui te plaît déjà est très bien.</p>
    </main>
  `,
})
export class TenuesComponent {
  occasions = OCCASIONS;
  ambiances = AMBIANCES;
  occasion = signal<typeof OCCASIONS[number]['id']>('quotidien');
  ambiance = signal<typeof AMBIANCES[number]['id']>('sobre');
  outfit = computed(() => outfitFor(this.occasion(), this.ambiance()));
  links = shopLinks;
}
