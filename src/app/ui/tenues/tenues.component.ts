import { Component, computed, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { ImageMode, buildImagePrompt, generateImage } from '../../core/image/generate';
import { AMBIANCES, OCCASIONS, SITES, look, outfitFor, shopLinks } from '../../core/style';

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
        <svg id="outfit-flat" role="img" [attr.aria-label]="'Tenue à plat : ' + outfit().title" viewBox="0 0 200 270" class="flat">
          @for (p of flat(); track p.model) {
            <g class="flat-piece" [attr.data-kind]="p.kind" [attr.fill]="p.color" stroke="rgba(0,0,0,.35)" stroke-width="1.5" stroke-linejoin="round">
              @switch (p.kind) {
                @case ('jacket') { <path d="M54 14 L82 8 L90 22 L94 128 L54 128 L54 64 L44 78 L18 58 Z"/><path d="M146 14 L118 8 L110 22 L106 128 L146 128 L146 64 L156 78 L182 58 Z"/> }
                @case ('top') { <path d="M62 20 L82 14 Q100 28 118 14 L138 20 L170 56 L148 70 L138 58 L138 118 L62 118 L62 58 L52 70 L30 56 Z"/> }
                @case ('bottom') { <path d="M62 122 H138 L142 238 H108 L100 150 L92 238 H58 Z"/> }
                @case ('shoes') { <path d="M40 246 q0 -10 14 -10 h26 q10 0 10 12 v6 h-50 z M110 248 q0 -12 10 -12 h26 q14 0 14 10 v8 h-50 z"/> }
                @case ('watch') { <rect x="172" y="104" width="14" height="30" rx="4"/><circle cx="179" cy="119" r="9"/> }
                @case ('sock') { <rect x="12" y="200" width="18" height="40" rx="6"/><rect x="34" y="200" width="18" height="40" rx="6"/> }
              }
            </g>
          }
        </svg>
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
        <button id="copy-prompt" type="button" (click)="copyPrompt()">Copier la demande (ChatGPT, Gemini…)</button>
        <a class="assistant-link" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT</a>
        <a class="assistant-link" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer">Gemini</a>
        @if (copyHint()) { <p id="copy-hint" role="status" class="note">{{ copyHint() }}</p> }
        @if (busy()) { <p role="status" class="note">Je dessine…</p> }
        @if (imageHint()) { <p id="image-hint" role="status" class="note">{{ imageHint() }}</p> }
        @if (image()) {
          <img id="outfit-image" [src]="image()" [alt]="'Tenue : ' + outfit().title" />
          <button id="image-close" type="button" (click)="image.set(null)">Fermer</button>
        }
      </section>
      <section id="sites">
        <h2>Sites tendances pour hommes</h2>
        <ul>
          @for (x of sites; track x.url) {
            <li><a class="site-link" [href]="x.url" target="_blank" rel="noopener noreferrer">{{ x.name }}</a> : {{ x.about }}</li>
          }
        </ul>
      </section>
      <p class="note">Ce sont des modèles connus, mais je ne vérifie ni leur disponibilité ni leur prix. Les liens ouvrent une recherche sur un autre site ; rien n'est acheté ni envoyé d'ici. Prends le temps, ou pas du tout : porter ce qui te plaît déjà est très bien.</p>
    </main>
  `,
})
export class TenuesComponent {
  private deps = inject(DEPS);
  mode = signal<ImageMode>('plat');
  flat = computed(() => this.outfit().pieces.map(p => ({ model: p.model, ...look(p.name) })).sort((x, y) => (x.kind === 'jacket' ? 1 : 0) - (y.kind === 'jacket' ? 1 : 0)));
  image = signal<string | null>(null);
  imageHint = signal('');
  busy = signal(false);
  copyHint = signal('');
  async copyPrompt() {
    const text = buildImagePrompt(this.outfit().pieces.map(p => p.model), this.mode());
    try { await navigator.clipboard.writeText(text); this.copyHint.set("Copié. Colle-le dans ChatGPT ou Gemini avec ton abonnement : aucune photo de toi n'est nécessaire."); }
    catch { this.copyHint.set("Impossible de copier ici : " + text); }
  }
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
  sites = SITES;
}
