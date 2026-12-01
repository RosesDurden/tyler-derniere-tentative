import { STATIC_OPENING } from './core/coach/guardrails';

/** Dernier recours si le stockage ne s'ouvre pas : jamais un écran vide (spec §5). */
export function renderStartupFallback(host: HTMLElement): void {
  host.textContent = '';
  const main = document.createElement('main');
  main.className = 'screen';
  const p = document.createElement('p');
  p.className = 'coach-line';
  p.textContent = STATIC_OPENING;
  const a = document.createElement('a');
  a.href = 'tel:3114';
  a.textContent = "Besoin d'aide maintenant : 3114 (gratuit, 24 h/24)";
  main.append(p, a);
  host.append(main);
}
