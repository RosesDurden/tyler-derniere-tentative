import { InjectionToken } from '@angular/core';
import { AppDb } from './db';
import { Ask } from './ai/client';

export interface Deps { db: AppDb; ask: Ask; now: () => Date; newId: () => string }
export const DEPS = new InjectionToken<Deps>('DEPS');
