import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { updateMemory } from '../../core/coach/memory';
import { DEPS } from '../../core/deps';
import { sendToCoach, SILENT_USER_TEXT } from '../../core/coach/session';
import { STATIC_OPENING, isEchoSafe } from '../../core/coach/guardrails';
import { ChatMessage, VoiceId, Win } from '../../core/types';
import { pickRemembered } from '../../core/wins/wins';
import { dayKey } from '../../core/dates';
import { HelpCardComponent } from '../help/help-card.component';

@Component({
  selector: 'app-coach',
  imports: [HelpCardComponent],
  template: `
    <main class="screen coach">
      <a href="#/">← Accueil</a>
      <p class="coach-line">{{ opening }}</p>
      @if (remembered(); as r) {
        <p id="remembered" class="coach-line">Un jour, tu avais noté : « {{ r.text }} »
          @if (safeWins().length > 1) { <button id="another-win" type="button" (click)="another()">Une autre</button> }
        </p>
      }

      <div aria-live="polite">
      @for (m of messages(); track m.id) {
        <p class="bubble" [class.coach-line]="m.role === 'coach'" [class.mine]="m.role === 'user'">{{ m.text }}</p>
        @if (m.role === 'coach' && !fallbackIds().has(m.id)) {
          <div class="feedback">
            <button type="button" class="feedback-helped" [class.chosen]="m.feedback === 'helped'" [attr.aria-pressed]="m.feedback === 'helped'" (click)="rate(m, 'helped')">Ça m'a aidé</button>
            <button type="button" class="feedback-annoyed" [class.chosen]="m.feedback === 'annoyed'" [attr.aria-pressed]="m.feedback === 'annoyed'" (click)="rate(m, 'annoyed')">Ça m'a énervé</button>
          </div>
        }
      }
      </div>
      @if (offlineNote()) {
        <p id="offline-note" class="note">(Le coach en ligne n'est pas joignable. Tu peux jeter un œil aux Réglages.)</p>
      }
      @if (waiting()) { <p class="waiting" role="status" aria-label="Le coach écrit">…</p> }
      @if (crisis()) {
        <div id="crisis-card"><app-help-card /></div>
      }

      <textarea #box id="coach-input" aria-label="Ton message" rows="3" placeholder="Si tu veux, écris quelques mots (ou rien du tout)"
                [value]="draft()" (input)="draft.set($any($event.target).value)"></textarea>
      <div class="actions">
        <button id="send" type="button" (click)="send(box)">Envoyer</button>
        <button id="stay-with-me" type="button" (click)="stay()">Reste avec moi</button>
        <button id="softer" type="button" (click)="softer()">Plus doucement</button>
      </div>

      <footer><app-help-card /></footer>
    </main>
  `,
})
export class CoachComponent implements OnInit, OnDestroy {
  private deps = inject(DEPS);
  private sessionId = this.deps.newId();
  private voiceOverride: VoiceId | undefined;
  opening = STATIC_OPENING;
  messages = signal<ChatMessage[]>([]);
  draft = signal('');
  waiting = signal(false);
  crisis = signal(false);
  offlineNote = signal(false);
  wins = signal<Win[]>([]);
  private winOffset = signal(0);
  /** Ni celles d'aujourd'hui, ni celles qui touchent à la crise, au jugement ou à la nourriture. */
  safeWins = computed(() => this.wins().filter(w => w.dayKey !== dayKey(this.deps.now()) && isEchoSafe(w.text)));
  /** Rien pendant une crise : un souvenir de réussite n'a pas sa place à ce moment-là. */
  remembered = computed(() => (this.crisis() ? null : pickRemembered(this.safeWins(), dayKey(this.deps.now()), this.winOffset())));
  another() { this.winOffset.update(n => n + 1); }
  async ngOnInit() {
    try { this.wins.set(await this.deps.db.listRecentWins(50)); } catch { /* le coach reste utilisable sans rappel */ }
  }
  fallbackIds = signal<ReadonlySet<string>>(new Set());

  private async deliver(text: string) {
    this.waiting.set(true);
    try {
      const mine: ChatMessage = { id: 'local-' + this.messages().length, sessionId: this.sessionId, role: 'user', text, createdAt: '' };
      this.messages.update(l => [...l, mine]);
      const r = await sendToCoach(this.deps, this.sessionId, text, this.voiceOverride ? { voice: this.voiceOverride } : undefined);
      if (r.showCrisisCard) this.crisis.set(true);
      this.messages.update(l => [...l, r.message]);
      this.offlineNote.set(r.usedFallback);
      if (r.usedFallback) this.fallbackIds.update(s => new Set(s).add(r.message.id));
      this.dirty = true;
    } finally {
      this.waiting.set(false);
    }
  }

  private dirty = false;
  private onHidden = () => { if (document.visibilityState === 'hidden') this.flushMemory(); };
  constructor() { document.addEventListener('visibilitychange', this.onHidden); }
  ngOnDestroy() { document.removeEventListener('visibilitychange', this.onHidden); this.flushMemory(); }
  private flushMemory() { if (!this.dirty) return; this.dirty = false; void updateMemory(this.deps, this.sessionId); }

  async rate(m: ChatMessage, feedback: 'helped' | 'annoyed') {
    await this.deps.db.setFeedback(m.id, feedback);
    this.messages.update(l => l.map(x => x.id === m.id ? { ...x, feedback } : x));
    this.dirty = true;
  }

  async send(box: HTMLTextAreaElement) {
    const text = this.draft().trim();
    if (!text || this.waiting()) return;
    this.draft.set('');
    box.value = '';
    await this.deliver(text);
  }

  async stay() {
    if (this.waiting()) return;
    await this.deliver(SILENT_USER_TEXT);
  }

  async softer() {
    if (this.waiting()) return;
    this.voiceOverride = 'doux';
    await this.deliver('Plus doucement, s\'il te plaît.');
  }
}
