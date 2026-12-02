import { Routes } from '@angular/router';
import { HomeComponent } from './ui/home/home.component';
import { SettingsComponent } from './ui/settings/settings.component';
import { CoachComponent } from './ui/coach/coach.component';
import { WeekComponent } from './ui/week/week.component';
import { ReminderComponent } from './ui/reminder/reminder.component';
import { MealsComponent } from './ui/meals/meals.component';
import { MuscuComponent } from './ui/muscu/muscu.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'coach', component: CoachComponent },
  { path: 'repas', component: MealsComponent },
  { path: 'muscu', component: MuscuComponent },
  { path: 'semaine', component: WeekComponent },
  { path: 'rappel', component: ReminderComponent },
  { path: 'reglages', component: SettingsComponent },
  { path: '**', redirectTo: '' },
];
