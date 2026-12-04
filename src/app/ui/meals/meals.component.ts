import { macrosText } from '../../core/meals/totals';
import { DayTotalsComponent } from '../totals/day-totals.component';
import { DEFAULT_TARGETS, dayTotals } from '../../core/meals/totals';
import { Targets } from '../../core/types';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, OnDestroy, OnInit, computed, inject, signal, viewChild, ElementRef } from '@angular/core';
import { DEPS } from '../../core/deps';
import { describeForEstimate, estimateMeal, saveMeal, parseManualKcal, MealEstimate } from '../../core/meals/estimate';
import { awardForMeal } from '../../core/xp/xp';
import { FoodItem, clampQty, fileToJpegBase64, foodsToText, identifyFoods } from '../../core/meals/photo';
import { isBarcode, kcalForGrams, lookupBarcode, Product } from '../../core/meals/barcode';
import { takePhoto } from '../../core/meals/handoff';
import { startScan } from '../../core/meals/scanner';
import { addDaysKey, dayKey } from '../../core/dates';
import { Meal, MOODS, Mood } from '../../core/types';
import { DayRef, addForgotten, moveMeal, recentDays } from '../../core/meals/days';
import { observationState } from '../../core/observation/period';

const FAIL_HINTS: Record<string, string> = {
  'no-key': "La clé d'accès manque : tu peux l'ajouter dans Réglages.",
  'auth': "La clé d'accès n'est pas reconnue : tu peux la vérifier dans Réglages.",
  'network': "Pas de connexion pour l'instant.",
  'rate': 'Le service est très sollicité, réessaie dans un moment.',
  'server': 'Le service ne répond pas pour l\'instant.',
  'bad-response': "Le service a refusé la demande (code inattendu).",
  'invalid': "La réponse n'a pas pu être lue comme un nombre.",
};

/** Message calme ; pour un refus inattendu, le code et le motif donné par le service aident à comprendre. */
export function failText(r: { reason: string; status?: number; detail?: string }): string {
  if (r.detail && /credit balance|billing|credits/i.test(r.detail)) return "Le crédit de ta clé Anthropic semble épuisé : vérifie la facturation sur console.anthropic.com.";
  const base = FAIL_HINTS[r.reason] ?? FAIL_HINTS['invalid'];
  if (r.reason === 'invalid' && r.detail) return `${base} Réponse reçue : « ${r.detail} »`;
  return r.reason === 'bad-response' && r.status ? `${base} (code ${r.status}${r.detail ? ' : ' + r.detail : ''})` : base;
}

type Stage = 'idle' | 'proposal' | 'failed' | 'manual' | 'scan' | 'product' | 'photo' | 'photo-wait' | 'photo-fail';

@Component({
  selector: 'app-meals',
  imports: [DayTotalsComponent, CdkDropListGroup, CdkDropList, CdkDrag, CdkDragHandle],
  template: `
    <main class="screen meals">
      <a href="#/">← Accueil</a>
      <h1>Repas</h1>

      <textarea #box id="meal-text" aria-label="Ce que tu as mangé" rows="3" placeholder="Ce que tu as mangé, comme tu veux"
                [value]="text()" (input)="onText($any($event.target).value)"></textarea>
      @if (observing()) {
        <section id="obs-extras" class="obs-extras">
          <div class="chips" role="group" aria-label="Comment tu te sens (facultatif)">
            @for (m of moods; track m) {
              <button type="button" class="mood-choice" [attr.data-mood]="m" [attr.aria-pressed]="mood() === m" (click)="mood.set(mood() === m ? null : m)">{{ m }}</button>
            }
          </div>
          <input id="meal-context" aria-label="Un mot de contexte (facultatif)" type="text" maxlength="140" placeholder="Un mot de contexte, si tu veux"
                 [value]="context()" (input)="context.set($any($event.target).value)" />
          <input id="meal-time" aria-label="Heure du repas (facultatif)" type="time" [value]="time()" (input)="time.set($any($event.target).value)" />
          <button id="meal-yesterday" type="button" class="mood-choice" [attr.aria-pressed]="yesterday()" (click)="yesterday.set(!yesterday())">Hier</button>
          @if (timeHint()) { <p id="time-hint" role="status" class="note">Cette heure n'est pas encore passée, ou date de plus de deux jours. Si c'était hier, touche « Hier ».</p> }
        </section>
      }
      @if (stage() === 'idle') {
        <button id="estimate" type="button" (click)="runEstimate()">Estimer</button>
        <button id="scan-open" type="button" (click)="openScan()">Scanner un code-barres</button>
        <button id="photo-open" type="button" (click)="photoInput.click()">Prendre une photo</button>
        <button id="photo-library" type="button" (click)="libraryInput.click()">Choisir une photo</button>
      }
      <input #photoInput id="photo-file" type="file" accept="image/*" capture="environment" hidden (change)="onPhoto($any($event.target))" />
      <input #libraryInput id="photo-library-file" type="file" accept="image/*" hidden (change)="onPhoto($any($event.target))" />

      @if (stage() === 'photo-wait') { <p id="photo-wait" role="status" class="note">Je regarde la photo…</p> }
      @if (stage() === 'photo-fail') {
        <p id="photo-fail" role="status" class="note">{{ photoHint() }} Tu peux écrire ce que c'est à la main.</p>
        <button type="button" class="quiet" (click)="stage.set('idle')">D'accord</button>
      }
      @if (stage() === 'photo') {
        <section id="photo-list">
          <p>Coche ce qui est bien reconnu. Sinon, écris ce que c'est.</p>
          @for (f of foods(); track $index) {
            <div class="food-row">
              <label><input type="checkbox" class="food-check" [checked]="f.ok" (change)="setFood($index, { ok: $any($event.target).checked })" /> {{ f.name }}</label>
              <span class="qty" role="group" [attr.aria-label]="'Nombre de ' + f.name">
                <button type="button" class="qty-less" aria-label="Un de moins" [disabled]="f.qty <= 1" (click)="setFood($index, { qty: clampQty(f.qty - 1) })">−</button>
                <span class="food-qty" aria-live="polite">{{ f.qty }}</span>
                <button type="button" class="qty-more" aria-label="Un de plus" (click)="setFood($index, { qty: clampQty(f.qty + 1) })">+</button>
              </span>
              @if (!f.ok) { <input class="food-fix" type="text" aria-label="Ce que c'est vraiment" placeholder="Ce que c'est" [value]="f.fix" (input)="setFood($index, { fix: $any($event.target).value })" /> }
            </div>
          }
          <input id="food-extra" type="text" aria-label="Autre chose dans l'assiette" placeholder="Autre chose ?" [value]="extraFood()" (input)="extraFood.set($any($event.target).value)" />
          <button id="photo-use" type="button" (click)="usePhoto(box)">Utiliser cette liste</button>
          <button type="button" class="quiet" (click)="stage.set('idle')">Annuler</button>
        </section>
      }

      @if (stage() === 'scan') {
        <section id="scan">
          <video id="scan-video" #video muted playsinline aria-label="Caméra pour le code-barres"></video>
          <input id="barcode-input" aria-label="Numéro du code-barres" type="text" inputmode="numeric" placeholder="Ou tape le numéro"
                 [value]="code()" (input)="code.set($any($event.target).value)" />
          <button id="barcode-go" type="button" (click)="searchCode(code())">Chercher</button>
          <button id="scan-close" type="button" (click)="closeScan()">Fermer</button>
          @if (scanHint()) { <p id="scan-hint" role="status" class="note">{{ scanHint() }}</p> }
        </section>
      }
      @if (stage() === 'product' && product()) {
        <section id="product">
          <p>{{ product()!.name }} : {{ product()!.kcalPer100g }} kcal pour 100 g</p>
          <input id="grams" aria-label="Quantité en grammes" type="text" inputmode="decimal" placeholder="Quantité en g"
                 [value]="grams()" (input)="grams.set($any($event.target).value)" />
          <button id="use-product" type="button" (click)="useProduct()">Utiliser</button>
          <button id="scan-close" type="button" (click)="closeScan()">Annuler</button>
          @if (scanHint()) { <p id="scan-hint" role="status" class="note">{{ scanHint() }}</p> }
        </section>
      }

      @if (waiting()) { <p id="estimating" role="status">Je regarde…</p> }

      @if (stage() === 'proposal') {
        <section id="proposal">
          <p>Estimation : environ {{ proposal()!.kcalMin }} – {{ proposal()!.kcalMax }} kcal@if (proposal()!.macros) { <br /><small id="proposal-macros">{{ macrosText(proposal()!.macros!) }}</small> }</p>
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

      @if (pending().length) {
        <section id="to-estimate">
          <h2>À estimer</h2>
          <p class="note">Des repas notés sans chiffres. Tu peux relancer l'estimation quand tu veux.</p>
          @for (m of pending(); track m.id) {
            <div class="pending-item">
              <span>{{ m.text }} <small>({{ dayLabel(m.dayKey) }})</small></span>
              <button type="button" class="re-estimate" [attr.data-id]="m.id" [disabled]="reBusy() === m.id" (click)="reEstimate(m)">Estimer</button>
            </div>
            @if (reFail() === m.id) {
              <div class="re-fail" role="status">
                <p class="note">{{ reHint() }}</p>
                <input id="re-manual" aria-label="Nombre de kcal" type="text" inputmode="numeric" placeholder="Ou saisis un nombre de kcal"
                       [value]="reManual()" (input)="reManual.set($any($event.target).value)" />
                <button id="re-manual-save" type="button" (click)="reSaveManual(m)">Enregistrer</button>
              </div>
            }
          }
        </section>
      }

      @if (todayMeals().length) { <app-day-totals id="today-totals" [meals]="todayMeals()" [targets]="targets()" /> }
      <section id="meal-list" cdkDropListGroup>
        <p class="note">Glisse un repas par sa poignée vers un autre jour, ou utilise « Déplacer vers… ».</p>
        @for (d of days(); track d.key) {
          <section class="day" [attr.data-day]="d.key">
            <h2>{{ d.label }}@if (d.meals.length) { <small class="day-sum">{{ sum(d.meals) }}</small> }</h2>
            <div cdkDropList class="day-list" [cdkDropListData]="d.key" [cdkDropListSortingDisabled]="true" (cdkDropListDropped)="onDrop($event)">
              @for (m of d.meals; track m.id) {
                <div cdkDrag [cdkDragData]="m" class="meal-card" [class.open]="open() === m.id">
                  <div class="meal-row">
                    <span cdkDragHandle class="grip" aria-label="Glisser vers un autre jour" role="img">⠿</span>
                    <button type="button" class="meal-item" [attr.aria-expanded]="open() === m.id" (click)="toggle(m.id)">
                      <span class="meal-text">{{ m.text }}</span>
                      <span class="meal-chips">
                        @if (m.kcalMin === null) { <span class="chip none">sans chiffres</span> }
                        @else {
                          <span class="chip kcal">{{ m.kcalMin === m.kcalMax ? m.kcalMin : m.kcalMin + ' – ' + m.kcalMax }} kcal</span>
                          @if (m.macros) {
                            <span class="chip carbs" title="Glucides">Gluc. {{ m.macros.carbs }} g</span>
                            <span class="chip prot" title="Protéines">Prot. {{ m.macros.protein }} g</span>
                            <span class="chip fat" title="Lipides">Lip. {{ m.macros.fat }} g</span>
                          }
                        }
                        @if (m.late) { <span class="chip late">ajouté après coup</span> }
                      </span>
                    </button>
                  </div>
                  @if (open() === m.id) {
                    <div class="meal-panel">
                      <p class="detail">{{ detail(m) }}</p>
                      @if (observing()) {
                        <div class="meal-edit">
                          <p class="panel-label">Humeur</p>
                          <div class="chips" role="group" aria-label="Humeur de ce repas">
                            @for (x of moods; track x) {
                              <button type="button" class="edit-mood" [attr.data-mood]="x" [attr.aria-pressed]="editMood() === x" (click)="editMood.set(editMood() === x ? null : x)">{{ x }}</button>
                            }
                          </div>
                          <p class="panel-label">Contexte</p>
                          <input id="edit-context" aria-label="Contexte de ce repas" type="text" maxlength="140" placeholder="Où, avec qui, comment tu te sentais…" [value]="editContext()" (input)="editContext.set($any($event.target).value)" />
                          <button id="save-edit" type="button" (click)="saveEdit(m)">Enregistrer</button>
                        </div>
                      }
                      <p class="panel-label">Actions</p>
                      <div class="panel-actions">
                        <select id="move-day" aria-label="Déplacer vers un autre jour" (change)="moveTo(m, $any($event.target).value)">
                          <option value="">Déplacer vers…</option>
                          @for (o of days(); track o.key) { @if (o.key !== m.dayKey) { <option [value]="o.key">{{ o.label }}</option> } }
                        </select>
                        @if (m.kcalMin !== null) { <button type="button" class="re-estimate-again" (click)="reEstimate(m)">↻ Estimer à nouveau</button> }
                        <button type="button" class="delete-meal" (click)="remove(m.id)">Supprimer</button>
                      </div>
                      @if (reFail() === m.id && m.kcalMin !== null) { <p class="note re-hint" role="status">{{ reHint() }}</p> }
                    </div>
                  }
                </div>
              }
              @if (!d.meals.length) { <p class="note empty-day">Rien de noté</p> }
            </div>
            @if (d.key !== today()) {
              <button type="button" class="add-forgot quiet" [attr.data-day]="d.key" (click)="openForgot(d.key)">Ajouter un oubli</button>
              @if (forgotDay() === d.key) {
                <div class="forgot">
                  <input id="forgot-text" aria-label="Ce que tu avais oublié de noter" type="text" placeholder="Ce que tu avais oublié"
                         [value]="forgotText()" (input)="forgotText.set($any($event.target).value)" />
                  <button id="forgot-save" type="button" (click)="saveForgot()">Ajouter</button>
                  <button type="button" class="quiet" (click)="forgotDay.set(null)">Annuler</button>
                </div>
              }
            }
          </section>
        }
      </section>
    </main>
  `,
})
export class MealsComponent implements OnInit, OnDestroy {
  private deps = inject(DEPS);
  text = signal('');
  manual = signal('');
  manualError = signal(false);
  stage = signal<Stage>('idle');
  proposal = signal<MealEstimate | null>(null);
  days = signal<(DayRef & { meals: Meal[] })[]>([]);
  forgotDay = signal<string | null>(null);
  forgotText = signal('');
  open = signal<string | null>(null);
  waiting = signal(false);
  failReason = signal<string>('invalid');
  failDetail = signal<{ status?: number; detail?: string }>({});
  failHint = computed(() => failText({ reason: this.failReason(), ...this.failDetail() }));

  code = signal('');
  grams = signal('100');
  product = signal<Product | null>(null);
  scanHint = signal('');
  private stopScan: (() => void) | null = null;
  private videoRef = viewChild<ElementRef<HTMLVideoElement>>('video');

  moods = MOODS;
  observing = signal(false);
  mood = signal<Mood | null>(null);
  context = signal('');
  time = signal('');
  timeHint = signal(false);
  editMood = signal<Mood | null>(null);
  editContext = signal('');

  async ngOnInit() {
    const st = await this.deps.db.getSettings();
    this.targets.set(st.targets ?? DEFAULT_TARGETS);
    this.observing.set(observationState(st, this.deps.now()).state === 'active');
    await this.refresh();
    const handed = takePhoto(); // photo prise depuis l'accueil
    if (handed) await this.analyse(handed);
  }

  /** « HH:MM » → date. Après minuit mais avant 4 h, une heure du soir veut dire la veille. */
  yesterday = signal(false);
  targets = signal<Targets>(DEFAULT_TARGETS);
  todayMeals = computed(() => this.days().find(d => d.key === this.today())?.meals ?? []);
  sum(ms: Meal[]) { const t = dayTotals(ms); return t.counted ? `≈ ${t.kcal.min === t.kcal.max ? t.kcal.min : t.kcal.min + ' – ' + t.kcal.max} kcal` : ''; }
  pending = signal<Meal[]>([]);
  today = computed(() => dayKey(this.deps.now()));
  reBusy = signal<string | null>(null);
  reFail = signal<string | null>(null);
  reHint = signal('');
  reManual = signal('');
  /** Relance l'estimation d'un repas déjà noté ; en cas d'échec, message calme et saisie à la main possible. */
  async reEstimate(m: Meal) {
    this.reBusy.set(m.id); this.reFail.set(null);
    const r = await estimateMeal(this.deps, describeForEstimate(m));
    this.reBusy.set(null);
    if (r.ok) {
      await this.deps.db.updateMeal({ ...m, kcalMin: r.estimate.kcalMin, kcalMax: r.estimate.kcalMax, ...(r.estimate.macros ? { macros: r.estimate.macros } : {}) });
      await this.refresh();
      if (!r.estimate.macros) { this.reHint.set("L'estimation n'a pas renvoyé le détail des macros : réessaie dans un instant."); this.reManual.set(''); this.reFail.set(m.id); }
      return;
    }
    this.reHint.set(failText(r));
    this.reManual.set(''); this.reFail.set(m.id);
  }
  async reSaveManual(m: Meal) {
    const n = parseManualKcal(this.reManual());
    if (n === null) { this.reHint.set('Entre un nombre entier entre 1 et 20000.'); return; }
    await this.deps.db.updateMeal({ ...m, kcalMin: n, kcalMax: n });
    this.reFail.set(null);
    await this.refresh();
  }
  clampQty = clampQty;
  foods = signal<FoodItem[]>([]);
  extraFood = signal('');
  photoHint = signal('');
  /** Remplaçable dans les tests. */
  readPhoto: (f: Blob) => Promise<string> = fileToJpegBase64;
  async onPhoto(input: HTMLInputElement) {
    const file = input.files?.[0]; input.value = '';
    if (file) await this.analyse(file);
  }
  private async analyse(file: Blob) {
    this.stage.set('photo-wait');
    let r;
    try { r = await identifyFoods(this.deps, await this.readPhoto(file)); } catch { r = { ok: false as const, reason: 'invalid' as const }; }
    if (r.ok && r.foods.length) {
      this.foods.set(r.foods.map(name => ({ name, ok: false, fix: '', qty: 1 }))); this.extraFood.set(''); this.stage.set('photo');
    } else {
      this.photoHint.set(r.ok ? "Je n'ai rien reconnu sur la photo." : (r.reason === 'invalid' ? "Je n'ai pas pu lire la réponse pour cette photo." : failText(r)));
      this.stage.set('photo-fail');
    }
  }
  setFood(i: number, patch: Partial<FoodItem>) { this.foods.update(l => l.map((f, k) => (k === i ? { ...f, ...patch } : f))); }
  usePhoto(box: HTMLTextAreaElement) {
    const t = foodsToText(this.foods(), this.extraFood());
    this.text.set(t); box.value = t; this.stage.set('idle');
  }
  private parseTime(hhmm: string): Date | undefined {
    if (!hhmm) return undefined;
    const [h, m] = hhmm.split(':').map(Number);
    const now = this.deps.now();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
    if (this.yesterday()) { d.setDate(d.getDate() - 1); return d; }
    if (d.getTime() > now.getTime() && now.getHours() < 4) d.setDate(d.getDate() - 1);
    return d;
  }
  ngOnDestroy() { this.endCamera(); }

  private endCamera() { this.stopScan?.(); this.stopScan = null; }

  async openScan() {
    this.code.set(''); this.scanHint.set(''); this.product.set(null); this.stage.set('scan');
    await new Promise(r => setTimeout(r, 0));
    const v = this.videoRef()?.nativeElement;
    if (!v) return;
    try {
      this.stopScan = await startScan(v, c => { if (this.stage() === 'scan') void this.searchCode(c); });
      if (this.stage() !== 'scan') this.endCamera();
    } catch {
      this.scanHint.set("La caméra n'est pas disponible : tu peux taper le numéro.");
    }
  }
  closeScan() { this.endCamera(); this.stage.set('idle'); this.scanHint.set(''); }

  async searchCode(c: string) {
    if (!isBarcode(c)) { this.scanHint.set('Ce numéro ne ressemble pas à un code-barres (8, 12 ou 13 chiffres).'); return; }
    const r = await lookupBarcode(c);
    if (!r.ok) {
      this.scanHint.set(r.reason === 'network' ? 'Pas de connexion pour chercher ce produit.' : "Je n'ai pas trouvé ce produit : tu peux le décrire avec des mots.");
      return;
    }
    this.endCamera();
    this.product.set(r.product); this.scanHint.set(''); this.stage.set('product');
  }

  useProduct() {
    const p = this.product();
    const g = Number(this.grams().replace(',', '.'));
    const kcal = p ? kcalForGrams(p.kcalPer100g, g) : null;
    if (!p || kcal === null) { this.scanHint.set('Entre une quantité en grammes (par exemple 150).'); return; }
    this.text.set(`${p.name}, ${Math.round(g)} g`);
    this.proposal.set({ kcalMin: kcal, kcalMax: kcal });
    this.scanHint.set(''); this.stage.set('proposal');
  }

  private async refresh() {
    const today = dayKey(this.deps.now());
    const refs = recentDays(this.deps.now());
    const all = await this.deps.db.listMeals(addDaysKey(today, -6), today);
    const at = (m: Meal) => m.eatenAt ?? m.createdAt;
    // Les repas sans heure fiable (ajoutés après coup) viennent après les autres.
    this.days.set(refs.map(r => ({ ...r, meals: all.filter(m => m.dayKey === r.key).sort((a, b) => Number(!!a.late) - Number(!!b.late) || at(a).localeCompare(at(b))) })));
    this.pending.set(all.filter(m => m.kcalMin === null).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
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
    if (r.ok) { this.proposal.set(r.estimate); this.stage.set('proposal'); } else { this.failReason.set(r.reason); this.failDetail.set({ status: r.status, detail: r.detail }); this.stage.set('failed'); }
  }

  detail(m: Meal) {
    if (m.kcalMin == null) return 'Noté sans chiffres';
    const kcal = m.kcalMin === m.kcalMax ? `environ ${m.kcalMin} kcal` : `environ ${m.kcalMin} – ${m.kcalMax} kcal`;
    return m.macros ? `${kcal} · ${macrosText(m.macros)}` : `${kcal} · macros : « Estimer à nouveau » les calcule`;
  }
  macrosText = macrosText;

  toggle(id: string) {
    this.open.update(o => (o === id ? null : id));
    const m = this.days().flatMap(d => d.meals).find(x => x.id === id);
    this.editMood.set(m?.mood ?? null);
    this.editContext.set(m?.context ?? '');
  }

  async saveEdit(m: Meal) {
    const next: Meal = { ...m };
    if (this.editMood()) next.mood = this.editMood()!; else delete next.mood;
    const c = this.editContext().trim().slice(0, 140);
    if (c) next.context = c; else delete next.context;
    await this.deps.db.updateMeal(next);
    await this.refresh();
  }

  async onDrop(e: CdkDragDrop<string, string, Meal>) {
    if (e.previousContainer === e.container) return;
    if (await moveMeal(this.deps, e.item.data, e.container.data)) { this.open.set(null); await this.refresh(); }
  }
  async moveTo(m: Meal, day: string) {
    if (day && await moveMeal(this.deps, m, day)) { this.open.set(null); await this.refresh(); }
  }
  dayLabel(key: string) { return (this.days().find(d => d.key === key)?.label ?? key).toLowerCase(); }
  openForgot(day: string) { this.forgotText.set(''); this.forgotDay.set(this.forgotDay() === day ? null : day); }
  async saveForgot() {
    const day = this.forgotDay();
    if (!day || !(await addForgotten(this.deps, day, this.forgotText()))) return;
    this.forgotDay.set(null); this.forgotText.set('');
    await this.refresh();
  }

  async remove(id: string) {
    await this.deps.db.deleteMeal(id);
    this.open.set(null);
    await this.refresh();
  }

  private reset(box: HTMLTextAreaElement) {
    this.mood.set(null); this.context.set(''); this.time.set(''); this.yesterday.set(false); this.timeHint.set(false);
    this.text.set(''); box.value = ''; this.manual.set(''); this.manualError.set(false);
    this.proposal.set(null); this.stage.set('idle');
  }

  private async store(box: HTMLTextAreaElement, kcal: MealEstimate | null) {
    const extras = this.observing() ? { mood: this.mood() ?? undefined, context: this.context(), eatenAt: this.parseTime(this.time()) } : {};
    try { await saveMeal(this.deps, this.text(), kcal, extras); } catch { this.timeHint.set(true); return; }
    await awardForMeal(this.deps); // en silence : aucun chiffre sur cet écran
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
