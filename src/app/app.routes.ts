import { Routes } from '@angular/router';
import { HomeComponent } from './ui/home/home.component';
import { SettingsComponent } from './ui/settings/settings.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'reglages', component: SettingsComponent },
  { path: '**', redirectTo: '' },
];
