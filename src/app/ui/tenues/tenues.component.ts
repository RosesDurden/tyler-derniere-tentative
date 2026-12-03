import { Component, computed, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { ImageMode, buildImagePrompt, generateImage } from '../../core/image/generate';
import { AMBIANCES, OCCASIONS, outfitFor, shopLinks } from '../../core/style';

const IMAGE_HINTS: Record<string, string> = {
  'no-key': "Il faut d'abord ajouter une clé pour les images dans Réglages.",
  'auth': "La clé pour les images n'est pas reconnue : tu peux la vérifier dans Réglages.",
  'rate': "Le quota ou le crédit de ta clé est peut-être épuisé (ou le service est très sollicité) : vérifie ton compte chez OpenAI, puis réessaie.",
  'server': "Le service ne répond pas pour l'instant.",
  'refused': "Le service n'a pas accepté cette demande.",
  'bad-response': "Le service n'a pas renvoyé d'image.",
  'network': "Pas de connexion pour l'instant.",
};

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
      <section class="outfit-image-zone">
        <div class="chips" role="group" aria-label="Présentation">
          <button type="button" class="mode-choice" data-mode="plat" [attr.aria-pressed]="mode() === 'plat'" (click)="mode.set('plat')">À plat</button>
          <button type="button" class="mode-choice" data-mode="porte" [attr.aria-pressed]="mode() === 'porte'" (click)="mode.set('porte')">Porté</button>
        </div>
        <button id="gen-image" type="button" [disabled]="busy()" (click)="imagine()">Imaginer cette tenue</button>
        @if (busy()) { <p role="status" class="note">Je dessine…</p> }
        @if (imageHint()) { <p id="image-hint" role="status" class="note">{{ imageHint() }}</p> }
        @if (image()) {
          <img id="outfit-image" [src]="image()" [alt]="'Tenue : ' + outfit().title" />
          <button id="image-close" type="button" (click)="image.set(null)">Fermer</button>
        }
      </section>
      <p class="note">Ce sont des modèles connus, mais je ne vérifie ni leur disponibilité ni leur prix. Les liens ouvrent une recherche sur un autre site ; rien n'est acheté ni envoyé d'ici. Prends le temps, ou pas du tout : porter ce qui te plaît déjà est très bien.</p>
    </main>
  `,
})
export class TenuesComponent {
  private deps = inject(DEPS);
  mode = signal<ImageMode>('plat');
  image = signal<string | null>(null);
  imageHint = signal('');
  busy = signal(false);
  async imagine() {
    if (this.busy()) return;
    this.busy.set(true); this.imageHint.set(''); this.image.set(null);
    try {
      const key = (await this.deps.db.getSettings()).imageKey;
      const r = await generateImage(key, buildImagePrompt(this.outfit().pieces.map(p => p.model), this.mode()));
      if (r.ok) this.image.set(r.dataUrl); else this.imageHint.set(IMAGE_HINTS[r.reason]);
    } finally { this.busy.set(false); }
  }

  occasions = OCCASIONS;
  ambiances = AMBIANCES;
  occasion = signal<typeof OCCASIONS[number]['id']>('quotidien');
  ambiance = signal<typeof AMBIANCES[number]['id']>('sobre');
  outfit = computed(() => outfitFor(this.occasion(), this.ambiance()));
  links = shopLinks;
}
