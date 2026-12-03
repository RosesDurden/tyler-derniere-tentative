// Contrôle du build : l'app doit être installable et utilisable hors ligne.
import { existsSync, readFileSync } from 'node:fs';

const dir = 'dist/compagnon/browser';
const errors = [];
const base = process.env.BASE_HREF ?? '/'; // ex. /tyler-derniere-tentative/ pour une adresse en sous-dossier

for (const f of ['ngsw.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'apple-touch-icon.png', 'index.html']) {
  if (!existsSync(`${dir}/${f}`)) errors.push(`fichier manquant : ${f}`);
}

if (existsSync(`${dir}/ngsw.json`)) {
  const ngsw = JSON.parse(readFileSync(`${dir}/ngsw.json`, 'utf8'));
  const urls = (ngsw.assetGroups ?? []).filter(g => g.installMode === 'prefetch').flatMap(g => g.urls ?? []);
  if (!urls.includes(`${base}index.html`)) errors.push('précache : index.html absent');
  if (!urls.some(u => u.endsWith('.js'))) errors.push('précache : aucun .js');
  if (!urls.some(u => u.endsWith('.css'))) errors.push('précache : aucun .css');
}

if (existsSync(`${dir}/index.html`)) {
  // La CSP interdit les gestionnaires en ligne : un onload= laisserait la feuille de style en media=print.
  if (!/base-uri 'self'/.test(readFileSync(`${dir}/index.html`, 'utf8'))) errors.push("index.html : la CSP doit contenir base-uri 'self'");
  if (/\sonload=/i.test(readFileSync(`${dir}/index.html`, 'utf8'))) errors.push('index.html contient un gestionnaire en ligne (onload=), bloqué par la CSP');
}

if (existsSync(`${dir}/_headers`)) {
  const h = readFileSync(`${dir}/_headers`, 'utf8');
  if (!/frame-ancestors 'none'/.test(h)) errors.push("_headers : frame-ancestors 'none' manquant");
  if (!/X-Content-Type-Options: nosniff/.test(h)) errors.push('_headers : X-Content-Type-Options manquant');
  for (const f of ['/ngsw.json', '/ngsw-worker.js', '/index.html']) {
    if (!new RegExp(`^${f.replace('.', '\\.')}\\s*\\n(\\s+.*\\n)*?\\s+Cache-Control: no-cache`, 'm').test(h)) errors.push(`_headers : ${f} doit être en Cache-Control: no-cache (mises à jour)`);
  }
} else if (process.env.HOSTING === 'netlify') {
  errors.push('fichier manquant : _headers (en-têtes de sécurité pour Netlify)');
}

if (existsSync(`${dir}/manifest.webmanifest`)) {
  const m = JSON.parse(readFileSync(`${dir}/manifest.webmanifest`, 'utf8'));
  if (m.display !== 'standalone') errors.push('manifeste : display doit valoir standalone');
  if (m.lang !== 'fr') errors.push('manifeste : lang doit valoir fr');
}

if (errors.length) {
  console.error('check-dist ÉCHEC :\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log('check-dist OK : build installable et utilisable hors ligne.');
