import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { openAppDb } from './app/core/db';
import { makeAsk } from './app/core/ai/client';
import { DEPS, Deps } from './app/core/deps';
import { fixRecipePortions } from './app/core/meals/portion';
import { backfillMacros } from './app/core/meals/estimate';
import { autoSyncIfDue } from './app/core/sync/gist';
import { installBusy } from './app/core/busy';
import { renderStartupFallback } from './app/startup-fallback';

async function start() {
  installBusy();
  const db = await openAppDb();
  const deps: Deps = {
    db,
    ask: makeAsk(async () => (await db.getSettings()).apiKey),
    now: () => new Date(),
    newId: () => crypto.randomUUID(),
  };
  await bootstrapApplication(App, { ...appConfig, providers: [...appConfig.providers, { provide: DEPS, useValue: deps }] });
  void fixRecipePortions(deps).catch(() => undefined); // repas issus d'une recette : 1 portion
  void backfillMacros(deps).catch(() => undefined); // complète les macros manquantes
  void autoSyncIfDue(deps); // facultatif, silencieux : voir Réglages → Synchroniser
}
start().catch(() => renderStartupFallback(document.body));
