import { Component, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { sendToCoach, SILENT_USER_TEXT } from '../../core/coach/session';
import { STATIC_OPENING } from '../../core/coach/guardrails';
import { ChatMessage, VoiceId } from '../../core/types';
import { HelpCardComponent } from '../help/help-card.component';

@Component({
  selector: 'app-coach',
  imports: [HelpCardComponent],
  template: `
    <main class="screen coach">
      <a href="#/">← Accueil</a>
      <p class="coach-line">{{ opening }}</p>

      @for (m of messages(); track m.id) {
        <p class="bubble" [class.coach-line]="m.role === 'coach'" [class.mine]="m.role === 'user'">{{ m.text }}</p>
      }
      @if (waiting()) { <p class="waiting">…</p> }
      @if (crisis()) {
        <div id="crisis-card"><app-help-card /></div>
      }

      <textarea #box id="coach-input" rows="3" placeholder="Si tu veux, écris quelques mots (ou rien du tout)"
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
export class CoachComponent {
  private deps = inject(DEPS);
  private sessionId = this.deps.newId();
  private voiceOverride: VoiceId | undefined;
  opening = STATIC_OPENING;
  messages = signal<ChatMessage[]>([]);
  draft = signal('');
  waiting = signal(false);
  crisis = signal(false);

  private async deliver(text: string) {
    this.waiting.set(true);
    try {
      const mine: ChatMessage = { id: 'local-' + this.messages().length, sessionId: this.sessionId, role: 'user', text, createdAt: '' };
      this.messages.update(l => [...l, mine]);
      const r = await sendToCoach(this.deps, this.sessionId, text, this.voiceOverride ? { voice: this.voiceOverride } : undefined);
      if (r.showCrisisCard) this.crisis.set(true);
      this.messages.update(l => [...l, r.message]);
    } finally {
      this.waiting.set(false);
    }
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
