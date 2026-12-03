import { Routes } from '@angular/router';
import { HomeComponent } from './ui/home/home.component';
import { SettingsComponent } from './ui/settings/settings.component';
import { CoachComponent } from './ui/coach/coach.component';
import { WeekComponent } from './ui/week/week.component';
import { ReminderComponent } from './ui/reminder/reminder.component';
import { MealsComponent } from './ui/meals/meals.component';
import { MuscuComponent } from './ui/muscu/muscu.component';
import { BienComponent } from './ui/bien/bien.component';
import { BilanComponent } from './ui/bilan/bilan.component';
import { ProgrammeComponent } from './ui/programme/programme.component';
import { ExercicesComponent } from './ui/exercices/exercices.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'coach', component: CoachComponent },
  { path: 'repas', component: MealsComponent },
  { path: 'muscu', component: MuscuComponent },
  { path: 'programme', component: ProgrammeComponent },
  { path: 'exercices', component: ExercicesComponent },
  { path: 'bien', component: BienComponent },
  { path: 'bilan', component: BilanComponent },
  { path: 'semaine', component: WeekComponent },
  { path: 'rappel', component: ReminderComponent },
  { path: 'reglages', component: SettingsComponent },
  { path: '**', redirectTo: '' },
];
