import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { InstallBannerComponent } from './ui/banner/banner.component';
import { UpdateNoticeComponent } from './ui/banner/update-notice.component';
import { isStandalone } from './core/persistence';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, InstallBannerComponent, UpdateNoticeComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly standalone = isStandalone();
}
