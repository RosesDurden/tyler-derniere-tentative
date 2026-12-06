import { Component, OnInit, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { addDaysKey, dayKey, startOfWeekKey } from '../../core/dates';
import { DAY_NAMES, WeekState, buildWeek, cellKey, dayType } from '../../core/week/schedule';
import { loadWeek, saveWeek } from '../../core/week/store';
import { portionText } from '../../core/meals/portion';
import { estimateAndStore, saveMeal } from '../../core/meals/estimate';
import { awardForMeal } from '../../core/xp/xp';
import { Recipe } from '../../core/recipes';
import { ShopGroup, shoppingList, shoppingText } from '../../core/week/shopping';

const TYPE_LABEL = { teletravail: 'Télétravail', bureau: 'Bureau', libre: 'Jour libre' } as const;

@Component({
  selector: 'app-semaine',
  template: `
    <main class="screen semaine">
      <a href="#/">← Accueil</a>
      <h1>Semaine à venir</h1>
      <div class="chips" role="group" aria-label="Semaine">
        <button type="button" id="week-current" [attr.aria-pressed]="!next()" (click)="setNext(false)">Cette semaine</button>
        <button type="button" id="week-next" [attr.aria-pressed]="next()" (click)="setNext(true)">Semaine prochaine</button>
      </div>
      <p class="note">Coche tes jours de télétravail et de salle : les horaires de repas s'adaptent. Des idées végétariennes, sans œuf ni poisson, pensées comme de vrais repas ; tu changes d'idée quand tu veux.</p>
      @for (d of table(); track d.dow) {
        <section class="week-day" [attr.data-day]="d.dow">
          <h2>{{ d.name }} <small>{{ d.date }} · {{ d.type }}</small></h2>
          <div class="day-toggles">
            <label class="toggle"><input type="checkbox" class="tw" [checked]="d.prefs.telework" (change)="toggle(d.dow, 'telework')" /><span>Télétravail</span></label>
            <label class="toggle"><input type="checkbox" class="gym" [checked]="d.prefs.gym" (change)="toggle(d.dow, 'gym')" /><span>Salle</span></label>
          </div>
          <ol class="timeline">
            @for (c of d.cells; track c.entry.id) {
              @if (c.recipe) {
                <li class="meal-cell" [class.eaten]="!!c.eaten" [attr.data-cell]="c.entry.id">
                  <time class="time">{{ c.entry.time }}</time>
                  <div class="cell-body">
                    <span class="cell-label">{{ c.entry.label }}</span>
                    <a class="dish" [href]="'#/recettes?open=' + c.recipe.id">{{ c.recipe.title }}</a>
                    <div class="cell-actions">
                      <label class="eat"><input type="checkbox" class="ate" [checked]="!!c.eaten" [disabled]="d.future" [attr.aria-label]="'Mangé : ' + c.recipe.title" (change)="eat(d.dow, c.entry.id, c.recipe)" /><span>J'ai mangé</span></label>
                      <button type="button" class="swap" (click)="swap(d.dow, c.entry.id)">↻ Changer</button>
                    </div>
                  </div>
                </li>
              } @else {
                <li class="info-cell"><time class="time">{{ c.entry.time }}</time><span class="cell-body">{{ c.entry.label }}</span></li>
              }
            }
          </ol>
        </section>
      }
      <section id="shopping" class="week-shop">
        <h2>Liste de courses <small>pour les plats choisis, ceux déjà mangés ou passés exclus</small></h2>
        <div class="day-toggles">
          <span class="toggle-label">Portions par plat</span>
          <button type="button" id="shop-less" class="step" aria-label="Une portion de moins" [disabled]="shopPortions() <= 1" (click)="setShopPortions(shopPortions() - 1)">−</button>
          <strong id="shop-portions">{{ shopPortions() }}</strong>
          <button type="button" id="shop-more" class="step" aria-label="Une portion de plus" [disabled]="shopPortions() >= 8" (click)="setShopPortions(shopPortions() + 1)">+</button>
        </div>
        <p class="note">2 portions = toi et une autre personne, pour chaque plat prévu. Ajuste selon ce que tu cuisines en double.</p>
        @for (g of shopping(); track g.aisle) {
          <h3 class="aisle">{{ g.aisle }}</h3>
          <ul class="shop-list">
            @for (it of g.items; track it.key) {
              <li><label class="shop-item" [class.done]="isChecked(it.key)"><input type="checkbox" class="shop-check" [checked]="isChecked(it.key)" (change)="toggleShop(it.key)" /><span>{{ it.text }}</span></label></li>
            }
          </ul>
        } @empty { <p class="note">Rien à acheter : tous les plats sont déjà mangés ou passés.</p> }
        @if (shopping().length) { <button type="button" id="shop-copy" (click)="copyShop()">Copier la liste</button> }
        @if (copyMsg()) { <p id="shop-msg" class="note" role="status">{{ copyMsg() }}</p> }
      </section>
    </main>
  `,
})
export class SemaineComponent implements OnInit {
  private deps = inject(DEPS);
  next = signal(false);
  private st = signal<WeekState>(loadWeek(''));
  weekStart = signal('');
  table = signal<{ dow: number; name: string; date: string; type: string; prefs: WeekState['days'][number]; future: boolean; cells: { entry: { id: string; time: string; label: string }; recipe: Recipe | null; eaten: string | undefined }[] }[]>([]);

  shopping = signal<ShopGroup[]>([]);
  shopPortions = signal(2);
  copyMsg = signal('');
  isChecked(k: string) { return this.st().shopChecked.includes(k); }
  toggleShop(k: string) {
    const st = this.st();
    this.commit({ ...st, shopChecked: st.shopChecked.includes(k) ? st.shopChecked.filter(x => x !== k) : [...st.shopChecked, k] });
  }
  setShopPortions(n: number) { this.commit({ ...this.st(), shopPortions: Math.min(8, Math.max(1, n)) }); }
  async copyShop() {
    const text = shoppingText(this.shopping(), new Set(this.st().shopChecked));
    try {
      if (navigator.share) await navigator.share({ title: 'Liste de courses', text });
      else await navigator.clipboard.writeText(text);
      this.copyMsg.set('Liste copiée (sans ce qui est déjà coché).');
    } catch { this.copyMsg.set("Je n'ai pas pu copier la liste : sélectionne le texte à la main."); }
  }

  ngOnInit() { this.setNext(false); }

  setNext(n: boolean) {
    this.next.set(n);
    const ws = addDaysKey(startOfWeekKey(this.deps.now()), n ? 7 : 0);
    this.weekStart.set(ws);
    this.st.set(loadWeek(ws));
    this.render();
  }

  private render() {
    const ws = this.weekStart(), st = this.st(), today = dayKey(this.deps.now());
    const grid = buildWeek(ws, st);
    const wanted: Recipe[] = [];
    grid.forEach((cells, dow) => { if (addDaysKey(ws, dow) < today) return; for (const c of cells) if (c.recipe && !st.eaten[cellKey(dow, c.entry.id)]) wanted.push(c.recipe); });
    this.shopPortions.set(st.shopPortions);
    this.shopping.set(shoppingList(wanted, st.shopPortions));
    this.table.set(grid.map((cells, dow) => {
      const key = addDaysKey(ws, dow);
      return { dow, name: DAY_NAMES[dow], date: key.slice(8) + '/' + key.slice(5, 7), type: TYPE_LABEL[dayType(dow, st.days[dow])], prefs: st.days[dow], future: key > today,
        cells: cells.map(c => ({ entry: c.entry, recipe: c.recipe, eaten: st.eaten[cellKey(dow, c.entry.id)] })) };
    }));
  }

  private commit(st: WeekState) { this.st.set(st); saveWeek(this.weekStart(), st); this.render(); }

  toggle(dow: number, k: 'telework' | 'gym') {
    const st = this.st();
    this.commit({ ...st, days: st.days.map((d, i) => (i === dow ? { ...d, [k]: !d[k] } : d)) });
  }

  swap(dow: number, id: string) {
    const st = this.st(), key = cellKey(dow, id);
    this.commit({ ...st, offsets: { ...st.offsets, [key]: (st.offsets[key] ?? 0) + 1 } });
  }

  /** Coché : le repas est noté (une portion) à la bonne journée ; décoché : il est retiré. */
  async eat(dow: number, id: string, r: Recipe) {
    const st = this.st(), key = cellKey(dow, id), mealId = st.eaten[key];
    if (mealId) {
      await this.deps.db.deleteMeal(mealId);
      const eaten = { ...st.eaten }; delete eaten[key];
      this.commit({ ...st, eaten });
      return;
    }
    const day = addDaysKey(this.weekStart(), dow), today = dayKey(this.deps.now());
    if (day > today) return;
    let meal;
    if (day === today) { meal = await saveMeal(this.deps, portionText(r.title), null, { recipeId: r.id }); await awardForMeal(this.deps); }
    else {
      meal = { id: this.deps.newId(), dayKey: day, createdAt: this.deps.now().toISOString(), text: portionText(r.title), kcalMin: null, kcalMax: null, recipeId: r.id, late: true };
      await this.deps.db.addMeal(meal);
    }
    this.commit({ ...st, eaten: { ...st.eaten, [key]: meal.id } });
    void estimateAndStore(this.deps, meal);
  }
}
