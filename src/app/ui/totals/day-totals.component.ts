import { Component, computed, input } from '@angular/core';
import { Meal, Range, Targets } from '../../core/types';
import { DEFAULT_TARGETS, dayTotals, positionOf } from '../../core/meals/totals';

const WORDS = { sous: 'en dessous du repère', dans: 'dans le repère', 'au-dessus': 'au-dessus du repère' } as const;
const fmt = (n: number) => n.toLocaleString('fr-FR');

/** Total estimé du jour face aux fourchettes de repères ; ton neutre, aucune couleur d'alerte. */
@Component({
  selector: 'app-day-totals',
  template: `
    <section class="day-totals" aria-label="Total estimé du jour">
      <h3>Total estimé</h3>
      @for (r of rows(); track r.key) {
        <div class="total-row" [attr.data-key]="r.key" [attr.data-pos]="r.pos">
          <div class="total-head"><span>{{ r.label }}</span><strong>{{ r.value }}</strong></div>
          <div class="total-bar" aria-hidden="true"><span class="fill" [style.width.%]="r.fill"></span><span class="band" [style.left.%]="r.bandFrom" [style.width.%]="r.bandWidth"></span></div>
          <small>repère {{ r.target }} · {{ r.word }}</small>
        </div>
      }
      <p class="note">
        Estimations, pas des mesures. @if (totals().uncounted) { {{ totals().uncounted }} repas sans chiffres ne sont pas comptés. }
        Les repères guident, ils ne sont pas des règles : mange à ta faim, et aucune compensation si un jour s'écarte.
      </p>
    </section>
  `,
})
export class DayTotalsComponent {
  meals = input.required<Meal[]>();
  targets = input<Targets>(DEFAULT_TARGETS);
  totals = computed(() => dayTotals(this.meals()));
  rows = computed(() => {
    const t = this.totals(), g = this.targets();
    const row = (key: string, label: string, unit: string, lo: number, hi: number, r: Range) => {
      const mid = (lo + hi) / 2, top = Math.max(r.max * 1.25, hi, 1);
      return { key, label, value: lo === hi ? `${fmt(lo)} ${unit}` : `${fmt(lo)} – ${fmt(hi)} ${unit}`, target: `${fmt(r.min)} – ${fmt(r.max)} ${unit}`, pos: positionOf(mid, r), word: WORDS[positionOf(mid, r)],
        fill: Math.min(100, (mid / top) * 100), bandFrom: (r.min / top) * 100, bandWidth: ((r.max - r.min) / top) * 100 };
    };
    const out = [row('kcal', 'Énergie', 'kcal', t.kcal.min, t.kcal.max, g.kcal)];
    if (t.hasMacros) out.push(row('carbs', 'Glucides', 'g', t.carbs, t.carbs, g.carbs), row('protein', 'Protéines', 'g', t.protein, t.protein, g.protein), row('fat', 'Lipides', 'g', t.fat, t.fat, g.fat));
    return out;
  });
}
