import { Component, OnInit, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { dayKey, startOfWeekKey } from '../../core/dates';
import { formatRange, summarizeWeek, WeekSummary } from '../../core/meals/week';
import { Meal } from '../../core/types';

interface DayRow { key: string; label: string; detail: string }

@Component({
  selector: 'app-week',
  template: `
    <main class="screen week">
      <a href="#/">← Accueil</a>
      <h1>Cette semaine</h1>
      @if (!loaded()) {
        <p></p>
      } @else if (!summary()) {
        <p>Rien noté cette semaine, et ce n'est pas grave.</p>
      } @else {
        <p>Moyenne des jours notés : <strong>{{ average() }}</strong></p>
      }
      @for (d of days(); track d.key) {
        <button type="button" class="day-item" (click)="toggle(d.key)">
          {{ d.label }}
          @if (open() === d.key) { <small class="day-detail">{{ d.detail }}</small> }
        </button>
      }
    </main>
  `,
})
export class WeekComponent implements OnInit {
  private deps = inject(DEPS);
  loaded = signal(false);
  summary = signal<WeekSummary | null>(null);
  average = signal('');
  days = signal<DayRow[]>([]);
  open = signal<string | null>(null);

  async ngOnInit() {
    const now = this.deps.now();
    const start = startOfWeekKey(now);
    const meals = await this.deps.db.listMeals(start, dayKey(now));
    const s = summarizeWeek(meals, start);
    this.summary.set(s);
    if (s) this.average.set(formatRange(s.avgMin, s.avgMax));
    this.days.set(this.rows(meals, s));
    this.loaded.set(true);
  }

  private rows(meals: Meal[], s: WeekSummary | null): DayRow[] {
    const keys = [...new Set(meals.map(m => m.dayKey))].sort();
    return keys.map(key => {
      const [y, m, d] = key.split('-').map(Number);
      const label = new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long' });
      const day = s?.byDay.find(x => x.dayKey === key);
      return { key, label, detail: day ? formatRange(day.kcalMin, day.kcalMax) : 'Noté sans chiffres' };
    });
  }

  toggle(key: string) { this.open.update(o => (o === key ? null : key)); }
}
