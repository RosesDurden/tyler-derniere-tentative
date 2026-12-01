import { Routes } from '@angular/router';
import { HomeComponent } from './ui/home/home.component';
import { SettingsComponent } from './ui/settings/settings.component';
import { CoachComponent } from './ui/coach/coach.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'coach', component: CoachComponent },
  { path: 'reglages', component: SettingsComponent },
  { path: '**', redirectTo: '' },
];
