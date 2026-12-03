import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { openAppDb } from './app/core/db';
import { makeAsk } from './app/core/ai/client';
import { DEPS, Deps } from './app/core/deps';
import { renderStartupFallback } from './app/startup-fallback';

async function start() {
  const db = await openAppDb();
  const deps: Deps = {
    db,
    ask: makeAsk(async () => (await db.getSettings()).apiKey),
    now: () => new Date(),
    newId: () => crypto.randomUUID(),
  };
  await bootstrapApplication(App, { ...appConfig, providers: [...appConfig.providers, { provide: DEPS, useValue: deps }] });
}
start().catch(() => renderStartupFallback(document.body));
