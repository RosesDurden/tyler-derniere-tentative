import { Component, DestroyRef, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';

/** Mise à jour prête : une ligne calme, jamais urgente, jamais bloquante. */
@Component({
  selector: 'app-update-notice',
  template: `
    @if (ready()) {
      <aside class="install-banner">
        Une mise à jour de l'app est prête.
        <button type="button" (click)="reload()">Recharger quand tu veux</button>
      </aside>
    }
  `,
})
export class UpdateNoticeComponent {
  ready = signal(false);
  reload: () => void = () => document.location.reload();

  constructor() {
    const sw = inject(SwUpdate, { optional: true });
    if (!sw?.isEnabled) return;
    const sub = sw.versionUpdates.subscribe(e => { if (e.type === 'VERSION_READY') this.ready.set(true); });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }
}
