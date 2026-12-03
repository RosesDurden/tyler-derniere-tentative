import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { estimateMeal, saveMeal, parseManualKcal, MealEstimate } from '../../core/meals/estimate';
import { dayKey } from '../../core/dates';
import { Meal } from '../../core/types';

const FAIL_HINTS: Record<string, string> = {
  'no-key': "La clé d'accès manque : tu peux l'ajouter dans Réglages.",
  'auth': "La clé d'accès n'est pas reconnue : tu peux la vérifier dans Réglages.",
  'network': "Pas de connexion pour l'instant.",
  'rate': 'Le service est très sollicité, réessaie dans un moment.',
  'server': 'Le service ne répond pas pour l\'instant.',
  'bad-response': "Le service a refusé la demande (code inattendu).",
  'invalid': "La réponse n'a pas pu être lue comme un nombre.",
};

type Stage = 'idle' | 'proposal' | 'failed' | 'manual';

@Component({
  selector: 'app-meals',
  template: `
    <main class="screen meals">
      <a href="#/">← Accueil</a>
      <h1>Repas</h1>

      <textarea #box id="meal-text" aria-label="Ce que tu as mangé" rows="3" placeholder="Ce que tu as mangé, comme tu veux"
                [value]="text()" (input)="onText($any($event.target).value)"></textarea>
      @if (stage() === 'idle') {
        <button id="estimate" type="button" (click)="runEstimate()">Estimer</button>
      }

      @if (waiting()) { <p id="estimating" role="status">Je regarde…</p> }

      @if (stage() === 'proposal') {
        <section id="proposal">
          <p>Estimation : environ {{ proposal()!.kcalMin }} – {{ proposal()!.kcalMax }} kcal</p>
          <button id="keep" type="button" (click)="keep(box)">Garder</button>
          <button id="correct" type="button" (click)="stage.set('manual')">Corriger</button>
          <button id="no-numbers" type="button" (click)="noNumbers(box)">Noter sans chiffres</button>
        </section>
      }
      @if (stage() === 'failed') {
        <section id="failed">
          <p>Je n'ai pas pu estimer ce repas. Ce n'est pas grave.</p>
          <p id="fail-hint" class="note">{{ failHint() }}</p>
          <button id="enter-number" type="button" (click)="stage.set('manual')">Saisir un nombre</button>
          <button id="no-numbers" type="button" (click)="noNumbers(box)">Noter sans chiffres</button>
        </section>
      }
      @if (stage() === 'manual') {
        <section id="manual">
          <input id="manual-kcal" aria-label="Nombre de kcal" type="text" inputmode="numeric" placeholder="Nombre de kcal"
                 [value]="manual()" (input)="manual.set($any($event.target).value)" />
          <button id="save-manual" type="button" (click)="saveManual(box)">Enregistrer</button>
          <button id="no-numbers" type="button" (click)="noNumbers(box)">Noter sans chiffres</button>
          @if (manualError()) { <p>Entre un nombre entier entre 1 et 20000.</p> }
        </section>
      }

      <section id="meal-list">
        <h2>Aujourd'hui</h2>
        @for (m of meals(); track m.id) {
          <button type="button" class="meal-item" (click)="toggle(m.id)">
            {{ m.text }}
            @if (open() === m.id) {
              <small class="detail">{{ detail(m) }}</small>
            }
          </button>
          @if (open() === m.id) {
            <button type="button" class="delete-meal" (click)="remove(m.id)">Supprimer</button>
          }
        }
      </section>
    </main>
  `,
})
export class MealsComponent implements OnInit {
  private deps = inject(DEPS);
  text = signal('');
  manual = signal('');
  manualError = signal(false);
  stage = signal<Stage>('idle');
  proposal = signal<MealEstimate | null>(null);
  meals = signal<Meal[]>([]);
  open = signal<string | null>(null);
  waiting = signal(false);
  failReason = signal<string>('invalid');
  failHint = computed(() => FAIL_HINTS[this.failReason()] ?? FAIL_HINTS['invalid']);

  async ngOnInit() { await this.refresh(); }

  private async refresh() {
    const today = dayKey(this.deps.now());
    this.meals.set(await this.deps.db.listMeals(today, today));
  }

  /** Si le texte change, la proposition ne le décrit plus : on repart de zéro. */
  onText(v: string) {
    this.text.set(v);
    if (this.stage() !== 'idle') { this.proposal.set(null); this.manualError.set(false); this.stage.set('idle'); }
  }

  async runEstimate() {
    if (!this.text().trim() || this.waiting()) return;
    this.waiting.set(true);
    const r = await estimateMeal(this.deps, this.text());
    this.waiting.set(false);
    if (r.ok) { this.proposal.set(r.estimate); this.stage.set('proposal'); } else { this.failReason.set(r.reason); this.stage.set('failed'); }
  }

  detail(m: Meal) {
    return m.kcalMin == null ? 'Noté sans chiffres' : m.kcalMin === m.kcalMax ? `environ ${m.kcalMin} kcal` : `environ ${m.kcalMin} – ${m.kcalMax} kcal`;
  }

  toggle(id: string) { this.open.update(o => (o === id ? null : id)); }

  async remove(id: string) {
    await this.deps.db.deleteMeal(id);
    this.open.set(null);
    await this.refresh();
  }

  private reset(box: HTMLTextAreaElement) {
    this.text.set(''); box.value = ''; this.manual.set(''); this.manualError.set(false);
    this.proposal.set(null); this.stage.set('idle');
  }

  private async store(box: HTMLTextAreaElement, kcal: MealEstimate | null) {
    await saveMeal(this.deps, this.text(), kcal);
    this.reset(box);
    await this.refresh();
  }

  async keep(box: HTMLTextAreaElement) { await this.store(box, this.proposal()); }
  async noNumbers(box: HTMLTextAreaElement) { if (this.text().trim()) await this.store(box, null); }

  async saveManual(box: HTMLTextAreaElement) {
    const n = parseManualKcal(this.manual());
    if (n === null) { this.manualError.set(true); return; }
    await this.store(box, { kcalMin: n, kcalMax: n });
  }
}
