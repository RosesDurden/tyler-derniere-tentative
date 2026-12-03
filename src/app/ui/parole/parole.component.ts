import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { dayKey } from '../../core/dates';
import { VOICES } from '../../core/coach/guardrails';
import { pickQuote } from '../../core/quotes';
import { VOICE_IDS, VoiceId } from '../../core/types';

/** Une phrase du jour dans la voix choisie. Emblèmes dessinés ici : aucune image de film ni d'acteur. */
@Component({
  selector: 'app-parole',
  template: `
    <main class="screen parole">
      <a href="#/">← Accueil</a>
      <h1>Une parole</h1>
      <div id="emblem" class="emblem" [attr.data-voice]="voice()" aria-hidden="true">
        @switch (voice()) {
          @case ('batman') {
            <svg viewBox="0 0 120 80" fill="currentColor"><path d="M60 14c-4 8-9 12-16 12-9 0-17-6-30-10 6 10 8 22 6 34 8-6 16-8 24-4 4 6 8 14 16 14s12-8 16-14c8-4 16-2 24 4-2-12 0-24 6-34-13 4-21 10-30 10-7 0-12-4-16-12z" opacity=".9"/></svg>
          }
          @case ('tyler') {
            <svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><rect x="24" y="28" width="60" height="34" rx="9" transform="rotate(-8 54 45)"/><circle cx="94" cy="24" r="7"/><circle cx="104" cy="40" r="4"/><circle cx="84" cy="12" r="3"/></svg>
          }
          @case ('bateman') {
            <svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="16" y="16" width="88" height="48" rx="4"/><path d="M30 32h40M30 44h28M30 54h18"/></svg>
          }
          @default {
            <svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M78 56A28 28 0 1 1 52 16a22 22 0 0 0 26 40z"/></svg>
          }
        }
      </div>
      <p class="emblem-label">{{ label() }}</p>
      <blockquote id="quote" role="status">{{ quote() }}</blockquote>
      <button id="another" type="button" (click)="more()">Une autre</button>
      <div class="chips" role="group" aria-label="Voix">
        @for (v of voices; track v) {
          <button type="button" class="voice-choice" [attr.data-voice]="v" [attr.aria-pressed]="voice() === v" (click)="choose(v)">{{ name(v) }}</button>
        }
      </div>
      <p class="note">Des phrases écrites pour ce compagnon, dans le style de chaque voix. Ce n'est pas un conseil de santé.</p>
    </main>
  `,
})
export class ParoleComponent implements OnInit {
  private deps = inject(DEPS);
  voices = VOICE_IDS;
  voice = signal<VoiceId>('batman');
  offset = signal(0);
  quote = computed(() => pickQuote(this.voice(), dayKey(this.deps.now()), this.offset()));
  label = computed(() => VOICES[this.voice()].label);
  name = (v: VoiceId) => VOICES[v].label;
  async ngOnInit() { this.voice.set((await this.deps.db.getSettings()).voice); }
  more() { this.offset.update(o => o + 1); }
  choose(v: VoiceId) { this.voice.set(v); this.offset.set(0); }
}
