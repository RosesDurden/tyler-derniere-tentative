import { Component, OnInit, inject, signal } from '@angular/core';
import { DEPS } from '../../core/deps';
import { OBSERVATION_DAYS, ObsState, observationState, startObservation, stopObservation } from '../../core/observation/period';
import { buildReport, reportToMarkdown } from '../../core/observation/report';

/** Deux semaines d'observation, sur demande. Aucun but, aucune note : un bilan qui décrit. */
@Component({
  selector: 'app-observation',
  template: `
    <main class="screen observation">
      <a href="#/">← Accueil</a>
      <h1>Observation</h1>
      @switch (state().state) {
        @case ('none') {
          <p>Pendant {{ days }} jours, tu notes tes repas comme d'habitude. Si tu veux, tu ajoutes une humeur, un mot, l'heure. Ensuite, un bilan qui décrit ce qui a été noté, sans note ni conclusion.</p>
          <button id="obs-start" type="button" class="big-button" (click)="start()">Commencer l'observation</button>
        }
        @case ('active') {
          <p id="obs-day">Jour {{ day() }} sur {{ days }}</p>
          <p class="note">Tu peux arrêter quand tu veux. Rien n'est obligatoire.</p>
          <div class="row">
            <button id="obs-report" type="button" (click)="show()">Voir le bilan</button>
            <button id="obs-stop" type="button" class="quiet" (click)="ask('stop')">Arrêter</button>
          </div>
        }
        @case ('finished') {
          <p id="obs-done">Observation terminée.</p>
          <div class="row">
            <button id="obs-report" type="button" (click)="show()">Voir le bilan</button>
            <button id="obs-restart" type="button" class="quiet" (click)="ask('restart')">Recommencer</button>
          </div>
        }
      }
      @if (pending()) {
        <div id="obs-confirm-box" role="alert" class="note">
          <p>{{ pending() === 'stop' ? "Arrêter maintenant ? La période s'arrête aujourd'hui ; le bilan reste disponible." : "Recommencer ? La période actuelle ne sera plus accessible ensuite. Tu peux d'abord exporter son bilan." }}</p>
          <button id="obs-confirm" type="button" (click)="confirm()">Oui</button>
          <button id="obs-cancel" type="button" class="quiet" (click)="pending.set(null)">Non, garder</button>
        </div>
      }
      @if (report()) {
        <pre id="report" class="report">{{ report() }}</pre>
        <button id="obs-export" type="button" (click)="exportReport()">Exporter (fichier texte)</button>
        <p class="note">Le fichier ne contient ni clé ni conversation. Tu choisis à qui le montrer.</p>
      }
    </main>
  `,
})
export class ObservationComponent implements OnInit {
  private deps = inject(DEPS);
  days = OBSERVATION_DAYS;
  state = signal<ObsState>({ state: 'none' });
  day = signal(0);
  report = signal('');
  pending = signal<'stop' | 'restart' | null>(null);

  async ngOnInit() { await this.refresh(); }
  private async refresh() {
    const s = observationState(await this.deps.db.getSettings(), this.deps.now());
    this.state.set(s);
    if (s.state === 'active') this.day.set(s.day);
  }
  async start() { await startObservation(this.deps); this.report.set(''); await this.refresh(); }
  ask(what: 'stop' | 'restart') { this.pending.set(what); }
  async confirm() {
    const what = this.pending(); this.pending.set(null);
    if (what === 'stop') await this.stop(); else if (what === 'restart') await this.start();
  }
  async stop() { await stopObservation(this.deps); await this.refresh(); }
  private period() { const s = this.state(); return s.state === 'none' ? null : { start: s.start, end: s.end }; }
  async show() {
    const p = this.period(); if (!p) return;
    this.report.set(reportToMarkdown(await buildReport(this.deps.db, p, this.deps.now())));
  }
  async exportReport() {
    const p = this.period(); if (!p) return;
    const md = this.report() || reportToMarkdown(await buildReport(this.deps.db, p, this.deps.now()));
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `observation-${p.start}-${p.end}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
