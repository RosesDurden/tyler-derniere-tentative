import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { dayKey } from '../../core/dates';
import { handOffPhoto } from '../../core/meals/handoff';
import { DAILY_CAP, XP_RULES, levelFor, questsDone, totalXp } from '../../core/xp/xp';
import { MOODS, Meal, Mood, Targets } from '../../core/types';
import { DEFAULT_TARGETS } from '../../core/meals/totals';
import { DayTotalsComponent } from '../totals/day-totals.component';
import { RecipeWishComponent } from '../recipe-wish/recipe-wish.component';
import { observationState, OBSERVATION_DAYS } from '../../core/observation/period';
import { DEPS } from '../../core/deps';
import { SyncError, SyncErrorKind, syncNow } from '../../core/sync/gist';

const SYNC_TEXT: Record<SyncErrorKind, string> = {
  'no-token': 'Pour synchroniser, enregistre d\'abord ton jeton GitHub dans Réglages.',
  'no-gist': 'Rien à récupérer pour l\'instant.',
  'short-pass': 'Le mot de passe doit faire au moins 8 caractères.',
  auth: 'Le jeton GitHub est refusé : vérifie-le dans Réglages.',
  network: 'Pas de connexion internet.',
  'wrong-passphrase': 'Ce mot de passe ne convient pas. Rien n\'a été modifié.',
  invalid: 'Les données reçues sont illisibles. Rien n\'a été modifié.',
  'too-big': 'La sauvegarde est trop volumineuse pour cette méthode.',
  server: 'GitHub ne répond pas pour l\'instant.',
};

@Component({
  selector: 'app-home',
  imports: [DayTotalsComponent, RecipeWishComponent],
  template: `
    <main class="screen home">
      <header class="brand">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        <p class="brand-name">Compagnon du soir</p>
      </header>

      <section class="hero">
        <a id="help-tonight" class="big-button" href="#/coach">Ça ne va pas ce soir</a>
        <p class="hero-sub">Je suis là. Tu n'as rien à faire de particulier.</p>
      </section>

      <app-recipe-wish />

      <section id="today" class="today-card" aria-label="Aujourd'hui">
        <h2>Aujourd'hui</h2>
        @if (obsDay()) { <p id="today-obs"><a href="#/observation">Observation : jour {{ obsDay() }} sur {{ days }}</a></p> }
        @if (todayMeals().length) {
          <p id="today-meals">{{ todayMeals().length }} repas noté{{ todayMeals().length > 1 ? 's' : '' }}</p>
          <ul class="today-list">@for (t of todayMeals().slice(-4); track $index) { <li>{{ t }}</li> }</ul>
        } @else { <p id="today-meals">Rien noté pour l'instant.</p> }
        <div id="checkin" class="chips" role="group" aria-label="Comment tu te sens ? (facultatif)">
          @for (m of moods; track m) {
            <button type="button" class="checkin-mood" [attr.data-mood]="m" [attr.aria-pressed]="lastMood() === m" (click)="checkIn(m)">{{ m }}</button>
          }
        </div>
        @if (checkMsg()) { <p id="checkin-msg" role="status" class="note">{{ checkMsg() }}</p> }
        @if (todayRaw().length) { <app-day-totals [meals]="todayRaw()" [targets]="targets()" /> }
        @if (todaySets()) { <p id="today-sets">Séance : {{ todaySets() }} série{{ todaySets() > 1 ? 's' : '' }} notée{{ todaySets() > 1 ? 's' : '' }}</p> }
      </section>

      @if (showXp()) {
        <section id="xp-home" class="today-card" aria-label="Niveau">
          <p id="xp-line">Niveau {{ level().level }} · {{ level().name }} · {{ xp() }} XP</p>
          <progress [value]="level().progress" max="1" aria-label="Progression du niveau"></progress>
          <details>
            <summary>Quêtes du jour : ce qui fait gagner de l'XP</summary>
            <ul id="xp-rules" class="today-list">
              @for (r of rules; track r.key) { <li class="quest" [class.done]="quests()[r.key].done" [attr.data-quest]="r.key"><span [style.text-decoration]="quests()[r.key].done ? 'line-through' : 'none'">{{ r.label }} : +{{ r.points }}@if (r.note) { <small> ({{ r.note }})</small> }</span>@if (quests()[r.key].done) { <small> ✓ fait aujourd'hui</small> } @else if (quests()[r.key].progress) { <small> ({{ quests()[r.key].progress }})</small> }</li> }
            </ul>
            <p class="note">Au plus {{ cap }} XP par jour. L'XP récompense des gestes, jamais des résultats, et ne baisse jamais.</p>
          </details>
        </section>
      }

      <section class="quick" aria-label="Noter un repas">
        <a id="quick-meal" class="big-button secondary" href="#/repas">Noter un repas</a>
        <div class="row">
          <button id="quick-photo" type="button" (click)="cam.click()">Prendre une photo</button>
          <button id="quick-library" type="button" (click)="lib.click()">Choisir une photo</button>
        </div>
        <input #cam id="home-photo" type="file" accept="image/*" capture="environment" hidden (change)="photo($any($event.target))" />
        <input #lib id="home-library" type="file" accept="image/*" hidden (change)="photo($any($event.target))" />
      </section>

      <section class="sync-home">
        <button id="sync-now" type="button" class="big-button secondary" [disabled]="busy()" (click)="go()">Synchroniser les données</button>
        @if (askPass()) {
          <div id="sync-ask">
            <input id="sync-home-pass" aria-label="Mot de passe de synchronisation" type="password" autocomplete="off" placeholder="Mot de passe de synchronisation"
                   [value]="pass()" (input)="pass.set($any($event.target).value)" />
            <label><input id="sync-remember" type="checkbox" [checked]="remember()" (change)="remember.set($any($event.target).checked)" /> Retenir sur cet appareil</label>
            <button id="sync-go" type="button" [disabled]="busy()" (click)="run()">Synchroniser</button>
          </div>
        }
        @if (message()) { <p id="sync-home-msg" role="status" class="note">{{ message() }} @if (needsSetup()) { <a id="sync-setup" href="#/reglages">Ouvrir Réglages</a> }</p> }
      </section>

      <details class="all-screens"><summary>Tous les écrans</summary>
      <nav class="footer-links" aria-label="Menu">
        <a href="#/repas">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><path d="M6 1v3M10 1v3M14 1v3"/></svg>
          <span>Repas</span>
        </a>
        <a href="#/muscu">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/></svg>
          <span>Muscu</span>
        </a>
        <a href="#/parole">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <span>Une parole</span>
        </a>
        <a href="#/tenues">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.4 7.3 16 3l-4 2-4-2-4.4 4.3L6 10l2-1v12h8V9l2 1z"/></svg>
          <span>Tenues</span>
        </a>
        <a href="#/recettes">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a4 4 0 0 0-4 4v1H6a3 3 0 0 0 0 6h1v6h10v-6h1a3 3 0 0 0 0-6h-2V7a4 4 0 0 0-4-4z"/></svg>
          <span>Recettes</span>
        </a>
        <a href="#/semaine-a-venir">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>
          <span>Semaine à venir</span>
        </a>
        <a href="#/frigo">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M5 10h14M9 6v2M9 13v3"/></svg>
          <span>Frigo → recettes</span>
        </a>
        <a href="#/observation">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>
          <span>Observation</span>
        </a>
        <a href="#/bien">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.4 5.6 6.1.5-4.6 4 1.4 6-5.3-3.2L6.7 19l1.4-6-4.6-4 6.1-.5z"/></svg>
          <span>Ce qui va bien</span>
        </a>
        <a href="#/bilan">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 2v7M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M8 6l4-4 4 4"/></svg>
          <span>Bilan</span>
        </a>
        <a href="#/semaine">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          <span>Semaine</span>
        </a>
        <a href="#/reglages">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>
          <span>Réglages</span>
        </a>
      </nav>
      </details>

      <a id="need-help-now" class="quiet" href="tel:3114">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>
        <span>Besoin d'aide maintenant</span>
      </a>
    </main>
  `,
})
export class HomeComponent implements OnInit {
  private deps = inject(DEPS);
  private router = inject(Router);
  days = OBSERVATION_DAYS;
  obsDay = signal(0);
  todayMeals = signal<string[]>([]);
  todaySets = signal(0);
  todayRaw = signal<Meal[]>([]);
  targets = signal<Targets>(DEFAULT_TARGETS);
  moods = MOODS;
  rules = XP_RULES;
  cap = DAILY_CAP;
  showXp = signal(true);
  xp = signal(0);
  quests = signal(questsDone([]));
  level = signal(levelFor(0));
  lastMood = signal<Mood | null>(null);
  checkMsg = signal('');

  async ngOnInit() {
    const today = dayKey(this.deps.now());
    const settings = await this.deps.db.getSettings();
    this.showXp.set(settings.showXp);
    this.targets.set(settings.targets ?? DEFAULT_TARGETS);
    this.xp.set(totalXp(await this.deps.db.listXp('0000-01-01', '9999-12-31')));
    this.level.set(levelFor(this.xp()));
    const dk = dayKey(this.deps.now());
    this.quests.set(questsDone(await this.deps.db.listXp(dk, dk)));
    const o = observationState(settings, this.deps.now());
    this.obsDay.set(o.state === 'active' ? o.day : 0);
    const ms = await this.deps.db.listMeals(today, today);
    this.todayRaw.set(ms);
    this.todayMeals.set(ms.sort((a, b) => (a.eatenAt ?? a.createdAt).localeCompare(b.eatenAt ?? b.createdAt)).map(m => m.text));
    this.todaySets.set((await this.deps.db.listSets(today, today)).length);
    const cs = (await this.deps.db.listCheckins(today, today)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    this.lastMood.set(cs.length ? cs[cs.length - 1].mood : null);
  }

  /** Un tap, aucun commentaire en retour : juste « noté ». */
  async checkIn(m: Mood) {
    const now = this.deps.now();
    await this.deps.db.addCheckin({ id: this.deps.newId(), dayKey: dayKey(now), createdAt: now.toISOString(), mood: m });
    this.lastMood.set(m);
    this.checkMsg.set(`Noté à ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}.`);
  }

  /** La photo part vers l'écran Repas, qui l'analyse ; rien n'est enregistré ici. */
  async photo(input: HTMLInputElement) {
    const f = input.files?.[0]; input.value = '';
    if (!f) return;
    handOffPhoto(f);
    await this.router.navigateByUrl('/repas');
  }

  busy = signal(false);
  message = signal('');
  askPass = signal(false);
  needsSetup = signal(false);
  pass = signal('');
  remember = signal(true);
  /** Remplaçable dans les tests. */
  syncFetch: typeof fetch = (...a) => fetch(...a);

  async go() {
    const s = await this.deps.db.getSettings();
    if (!s.syncToken) { this.needsSetup.set(true); this.message.set(SYNC_TEXT['no-token']); return; }
    this.needsSetup.set(false);
    if (s.syncPass) { this.pass.set(s.syncPass); await this.run(true); return; }
    this.message.set(''); this.askPass.set(true);
  }

  async run(fromStored = false) {
    this.busy.set(true); this.message.set('Synchronisation…'); this.needsSetup.set(false);
    try {
      const r = await syncNow(this.deps, this.pass(), this.syncFetch);
      if (this.remember() && !fromStored) await this.deps.db.saveSettings({ syncPass: this.pass() });
      this.askPass.set(false); this.pass.set('');
      this.message.set(r.added > 0 ? `Synchronisé : ${r.added} élément${r.added > 1 ? 's' : ''} reçu${r.added > 1 ? 's' : ''} de l'autre appareil.` : 'Synchronisé.');
    } catch (e) {
      const kind = e instanceof SyncError ? e.kind : 'server';
      if (kind === 'wrong-passphrase') await this.deps.db.saveSettings({ syncPass: null });
      this.needsSetup.set(kind === 'auth');
      if (kind === 'wrong-passphrase' || kind === 'short-pass') this.askPass.set(true);
      this.message.set(SYNC_TEXT[kind]);
    } finally { this.busy.set(false); }
  }
}
