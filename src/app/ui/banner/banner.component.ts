import { Component, input } from '@angular/core';

@Component({
  selector: 'app-install-banner',
  template: `
    @if (!standalone()) {
      <aside class="install-banner">
        Tu es dans Safari : tes données ici sont séparées de celles de l'app installée.
        Pour l'installer : bouton Partager, puis « Sur l'écran d'accueil », et ouvre l'app par son icône.
      </aside>
    }
  `,
})
export class InstallBannerComponent { standalone = input(false); }
