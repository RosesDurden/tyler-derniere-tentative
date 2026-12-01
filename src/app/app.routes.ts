import { Routes } from '@angular/router';
import { HomeComponent } from './ui/home/home.component';
import { SettingsComponent } from './ui/settings/settings.component';
import { CoachComponent } from './ui/coach/coach.component';
import { MealsComponent } from './ui/meals/meals.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'coach', component: CoachComponent },
  { path: 'repas', component: MealsComponent },
  { path: 'reglages', component: SettingsComponent },
  { path: '**', redirectTo: '' },
];
