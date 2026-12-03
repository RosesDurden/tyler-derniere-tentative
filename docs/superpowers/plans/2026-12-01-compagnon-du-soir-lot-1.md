# Compagnon du soir — Lot 1 « Le soir » — Plan de construction

> **Pour les agents qui exécutent :** SOUS-COMPÉTENCE REQUISE : utiliser superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans pour exécuter ce plan tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** une application web installable sur iPhone, avec un bouton « Ça ne va pas ce soir » qui ouvre un coach IA doux et qui se souvient, plus un journal de repas en langage naturel et une vue de la semaine, le tout stocké sur le téléphone.

**Architecture :** PWA statique en TypeScript sans framework, sans serveur à nous. Les données vivent dans IndexedDB. Le coach et l'estimation des calories appellent directement l'API d'IA depuis le navigateur, avec la clé de la personne. Chaque module reçoit ses dépendances (`Deps` : base, appel IA, horloge, générateur d'identifiants), ce qui permet de tout tester sans réseau.

**Pile :** Node 22, Vite, TypeScript, `vite-plugin-pwa`, `idb`, Vitest + jsdom + `fake-indexeddb`. Dernières versions stables.

**Spécification :** [docs/superpowers/specs/2026-12-01-compagnon-du-soir-design.md](../specs/2026-12-01-compagnon-du-soir-design.md) (lire d'abord, notamment §4 anti-objectifs et §5 contraintes).

## Contraintes globales

- Interface et coach en **français** ; on suppose la **France** (ressource d'urgence : **3114**).
- **iPhone**, application web **installée à l'écran d'accueil depuis Safari** (PWA). Pas de compte développeur Apple, pas de store.
- Données **uniquement dans IndexedDB** ; demander le **stockage persistant** ; **export / sauvegarde manuelle** facile.
- Modèles : coach `claude-sonnet-5-5` ; estimation des calories `claude-haiku-5-5`. Mon choix de plan : le résumé de mémoire utilise aussi `claude-haiku-5-5`.
- **Pas de serveur à nous.** Seules requêtes réseau autorisées : l'API d'IA (messages de conversation, résumé de mémoire, texte de chaque repas pour l'estimation). Aucun traceur, aucune police ni script externe.
- La clé d'accès est **saisie par la personne elle-même** et stockée sur l'appareil. L'agent qui exécute ne la voit ni ne la saisit jamais. Elle n'est **jamais** incluse dans l'export.
- **Anti-objectifs (spec §4)** : aucun message de verdict (« raté », « tu as craqué »), aucun score, aucune série, aucun rouge/vert, aucun conseil de restriction, aucun commentaire sur le poids ou le corps, jamais présenté comme un thérapeute.
- Le total calorique **du jour n'est jamais affiché par défaut** ; la semaine (moyenne et fourchette) oui.
- **Voix du coach (spec §7, ajout à approuver)** : Doux, Batman, Tyler Durden, Patrick Bateman. Une voix ne change que le style : les consignes passent avant, aucune citation longue de film, jamais un mot sur le physique des acteurs ni de comparaison avec un personnage ou un corps idéal. Batman par défaut ; « Plus doucement » repasse en voix douce ; les messages de repli restent en voix douce.
- Le bouton « Ça ne va pas ce soir » **ne s'ouvre jamais sur un écran vide**, même hors ligne.
- **Journée = de 04 h 00 à 03 h 59** (un repas à 01 h appartient à la veille). **La semaine commence le lundi.**
- Dépôt GitHub **privé**. **Aucun `git push` et aucune mise en ligne sans demande explicite de la personne.** Messages de commit : suivre l'attribution demandée par l'environnement.

## Adaptation Angular (décision de la personne, 2026-12-01)

La personne a demandé Angular pour le frontend et .NET « de préférence » pour le backend. Après explication (le document approuvé dit « pas de serveur à nous »), elle a choisi **« Angular seul, sans serveur »** : aucun backend .NET dans ce lot. Conséquences, qui l'emportent sur les passages Vite / TypeScript « maison » ci-dessous :

- **Pile :** Angular (composants autonomes, `@angular/service-worker` pour la PWA, routeur avec `withHashLocation()`), tests Vitest via l'exécuteur de tests d'Angular. La logique (dates, base, IA, coach, repas) reste du TypeScript pur, indépendant d'Angular.
- **Arborescence :** `src/main.ts`, `src/router.ts` et `src/ui/*.ts` du tableau ci-dessous deviennent `src/app/**` : logique dans `src/app/core/...` (mêmes noms de fichiers : `types.ts`, `dates.ts`, `db.ts`, `persistence.ts`, `ai/client.ts`, `deps.ts`, `coach/*`, `meals/*`), écrans en composants `src/app/ui/<nom>/<nom>.component.ts`, routes dans `src/app/app.routes.ts`. `Deps` est fourni par un `InjectionToken` (`DEPS`, dans `src/app/core/deps.ts`). Les tests de logique se trouvent à côté du code (`*.spec.ts`) et gardent les mêmes noms et signatures.
- **Écrans :** chaque `renderX(root, deps)` devient `XComponent` : mêmes identifiants (`#help-tonight`, `#stay-with-me`, `#softer`, `#api-key`, `#save-key`…), mêmes textes, mêmes comportements. Les tests d'écran utilisent `TestBed` au lieu d'un `div`.
- **Tâche 1 :** échafaudage avec `ng new` (sans SSR) puis `ng add @angular/pwa` ; le routeur maison est remplacé par le routeur Angular (une route `**` redirige vers l'accueil, testée) ; la CSP reste dans `src/index.html` ; manifeste et icônes dans `public/`.
- **Tâche 11 :** le build Angular produit `dist/<projet>/browser/` avec `ngsw.json` ; `scripts/check-dist.mjs` vérifie `ngsw.json` (liste de précache contenant `index.html`, un `.js` et un `.css`), `manifest.webmanifest` et les icônes.

## Points de vigilance (Review Focus)

La spec ne dit pas ce qui arrive dans ces cas ; chacun a son test dans la tâche indiquée.

1. **La clé manque, est refusée, ou il n'y a pas de réseau, un soir** → le coach répond par un message de repli doux et l'aide reste visible (Tâche 6).
2. **L'app est ouverte dans Safari au lieu de l'icône installée** (stockage séparé sur iOS, l'app semble vide) → bandeau d'explication (Tâche 10).
3. **L'IA renvoie une estimation absurde ou illisible** (texte libre, négatif, min > max, 50 000 kcal) → rien n'est enregistré avec un chiffre faux ; la personne saisit un chiffre ou note sans chiffres (Tâche 8).
4. **Une phrase de détresse écrite en majuscules, avec ou sans accents, ou quand l'IA est en panne** → la carte d'aide s'affiche quand même (Tâche 5 et 6).
5. **Semaine vide, ou jours non notés** → jamais « 0 kcal » ni une moyenne tirée vers le bas par les jours sans repas (Tâche 9).

## Structure des fichiers

| Fichier | Responsabilité |
|---|---|
| `index.html`, `src/main.ts`, `src/router.ts` | page, démarrage, routes `#/`, `#/coach`, `#/repas`, `#/semaine`, `#/reglages`, `#/rappel` |
| `src/types.ts`, `src/dates.ts` | types partagés ; clés de jour et de semaine |
| `src/db.ts`, `src/persistence.ts` | IndexedDB (`AppDb`) ; stockage persistant, détection « installée » |
| `src/ai/client.ts`, `src/deps.ts` | appel à l'API d'IA et erreurs typées ; `Deps` |
| `src/coach/guardrails.ts`, `session.ts`, `memory.ts` | consignes et ressources ; conversation ; mémoire et retours |
| `src/meals/estimate.ts`, `week.ts` | estimation et saisie des repas ; résumé de la semaine |
| `src/ui/*.ts`, `src/ui/styles.css` | écrans : home, coach, help, meals, week, settings, reminder, banner |
| `tests/*.test.ts`, `scripts/check-dist.mjs` | tests Vitest ; contrôle du build hors ligne |

---

### Tâche 1 : Socle PWA et écran d'accueil

**Fichiers :**
- Créer : `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (180 px), `src/main.ts`, `src/router.ts`, `src/ui/home.ts`, `src/ui/styles.css`
- Test : `tests/shell.test.ts`

**Interfaces :**
- Produit :
```ts
// src/router.ts
export type RouteRenderer = (root: HTMLElement) => void | Promise<void>;
export function startRouter(root: HTMLElement, routes: Record<string, RouteRenderer>, fallback: string): void; // routes "/", "/coach"…
// src/ui/home.ts
export function renderHome(root: HTMLElement): void;
```

- [ ] **Étape 1 : écrire les tests qui échouent** (`tests/shell.test.ts`, environnement jsdom)
```ts
it('le bouton mène au coach', () => {
  const root = document.createElement('div'); renderHome(root);
  const a = root.querySelector<HTMLAnchorElement>('#help-tonight')!;
  expect(a.textContent).toBe('Ça ne va pas ce soir');
  expect(a.getAttribute('href')).toBe('#/coach');
});
it("n'autorise que l'API d'IA comme requête externe", () => {
  const html = readFileSync('index.html', 'utf8');
  expect(html).toContain("connect-src 'self' https://api.anthropic.com");
  expect(html).toContain('lang="fr"');
});
it('une route inconnue affiche la route de repli', () => {
  location.hash = '#/nimporte'; const root = document.createElement('div');
  startRouter(root, { '/': r => { r.textContent = 'accueil'; } }, '/');
  expect(root.textContent).toBe('accueil');
});
```
- [ ] **Étape 2 : installer et configurer.** `npm init -y`, puis `npm install idb` et `npm install -D vite typescript vitest jsdom fake-indexeddb vite-plugin-pwa`. Configurer Vitest en `jsdom` dans `vite.config.ts`. Scripts : `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`), `check:dist` (`node scripts/check-dist.mjs`).
- [ ] **Étape 3 : lancer** `npm test`. Attendu : les trois tests ÉCHOUENT (modules absents).
- [ ] **Étape 4 : implémenter.** `index.html` : `lang="fr"`, meta `viewport-fit=cover`, `apple-mobile-web-app-capable`, `theme-color`, lien `apple-touch-icon`, et la CSP `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self' https://api.anthropic.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:">`. Manifeste (via `vite-plugin-pwa`, `registerType: 'autoUpdate'`, précache de tous les fichiers) : `name` « Compagnon du soir », `short_name` « Compagnon », `lang` `fr`, `display` `standalone`, `start_url` `/`, icônes 192 et 512. Icônes : simples disques de couleur calme (script ou outil au choix). Accueil : un grand bouton `#help-tonight`, et en pied de page de petits liens vers `#/repas`, `#/semaine`, `#/reglages` ; aucun chiffre. Style : calme, grands espaces, marges de zone sûre (`env(safe-area-inset-*)`), ni rouge ni vert.
- [ ] **Étape 5 : lancer** `npm test` puis `npm run build`. Attendu : 3 tests PASS ; build sans erreur ; `dist/sw.js` et `dist/manifest.webmanifest` existent.
- [ ] **Étape 6 : commit**
```bash
git add -A && git commit -m "feat: PWA shell with home screen and strict CSP"
```

---

### Tâche 2 : Stockage local, dates, persistance, sauvegarde

**Fichiers :**
- Créer : `src/types.ts`, `src/dates.ts`, `src/db.ts`, `src/persistence.ts`
- Test : `tests/dates.test.ts`, `tests/db.test.ts`, `tests/persistence.test.ts`

**Interfaces :**
- Produit :
```ts
// src/types.ts
export type ID = string;
export type VoiceId = 'doux' | 'batman' | 'tyler' | 'bateman';
export interface Settings { apiKey: string | null; reminderTime: string | null /* "HH:MM" */; voice: VoiceId }
export interface ChatMessage { id: ID; sessionId: ID; role: 'user' | 'coach'; text: string; createdAt: string /* ISO */; feedback?: 'helped' | 'annoyed' }
export interface Meal { id: ID; dayKey: string; createdAt: string; text: string; kcalMin: number | null; kcalMax: number | null }
export interface MemoryNote { summary: string; updatedAt: string }
export interface Backup { version: 1; exportedAt: string; reminderTime: string | null; voice: VoiceId; messages: ChatMessage[]; meals: Meal[]; memory: MemoryNote | null } // sans apiKey
// src/dates.ts
export function dayKey(d: Date, boundaryHour = 4): string;      // "AAAA-MM-JJ", heure locale
export function startOfWeekKey(d: Date): string;                // lundi de la semaine de dayKey(d)
// src/db.ts
export interface AppDb {
  getSettings(): Promise<Settings>;                              // défauts : apiKey null, reminderTime null, voice 'batman'
  saveSettings(patch: Partial<Settings>): Promise<Settings>;
  addMessage(m: ChatMessage): Promise<void>;
  listSessionMessages(sessionId: ID): Promise<ChatMessage[]>;    // ordre chronologique
  setFeedback(messageId: ID, feedback: 'helped' | 'annoyed'): Promise<void>;
  addMeal(m: Meal): Promise<void>;
  updateMeal(m: Meal): Promise<void>;
  deleteMeal(id: ID): Promise<void>;
  listMeals(fromDayKey: string, toDayKey: string): Promise<Meal[]>; // bornes incluses
  getMemory(): Promise<MemoryNote | null>;                       // null si résumé vide
  saveMemory(summary: string, now: Date): Promise<void>;         // '' efface
  exportAll(): Promise<Backup>;
  importAll(b: Backup): Promise<void>;                           // remplace tout, garde la clé locale
}
export function openAppDb(name?: string): Promise<AppDb>;
// src/persistence.ts
export function requestPersistence(): Promise<boolean>;
```

- [ ] **Étape 1 : écrire les tests qui échouent**
```ts
// dates — le 1er déc. 2026 est un mardi
expect(dayKey(new Date(2026, 11, 1, 23, 30))).toBe('2026-12-01');
expect(dayKey(new Date(2026, 11, 2, 1, 15))).toBe('2026-12-01');  // après minuit = soirée de la veille
expect(dayKey(new Date(2026, 11, 2, 4, 0))).toBe('2026-12-02');
expect(startOfWeekKey(new Date(2026, 11, 2))).toBe('2026-11-30');
expect(startOfWeekKey(new Date(2026, 11, 7, 2, 0))).toBe('2026-11-30'); // lundi 02 h = dimanche
// db (import 'fake-indexeddb/auto', un nom de base unique par test)
it('réglages par défaut puis fusionnés');                      // { apiKey: null, reminderTime: null, voice: 'batman' } puis patch
it('messages d une session dans l ordre, feedback enregistré');
it('listMeals inclut les deux bornes');
it('mémoire : saveMemory("x") puis getMemory() ; saveMemory("") donne null');
it('exportAll ne contient jamais apiKey');
it('importAll remplace messages et repas mais conserve la clé locale');
it('importAll rejette une version inconnue', async () => {
  await expect(db.importAll({ version: 99 } as any)).rejects.toThrow('backup-version');
});
// persistence
it('false si navigator.storage.persist est absent ; true si persist() résout true');
```
- [ ] **Étape 2 : lancer** `npx vitest run tests/dates.test.ts tests/db.test.ts tests/persistence.test.ts`. Attendu : ÉCHEC (modules absents).
- [ ] **Étape 3 : implémenter** les signatures ci-dessus. `idb` pour IndexedDB ; magasins `settings`, `messages` (index `sessionId`), `meals` (index `dayKey`), `memory`. Dates en heure locale.
- [ ] **Étape 4 : lancer** les mêmes commandes. Attendu : tous PASS.
- [ ] **Étape 5 : commit**
```bash
git add src/types.ts src/dates.ts src/db.ts src/persistence.ts tests && git commit -m "feat: local storage, day boundaries, backup"
```

---

### Tâche 3 : Client d'IA

**Fichiers :**
- Créer : `src/ai/client.ts`, `src/deps.ts`
- Test : `tests/client.test.ts`

**Interfaces :**
- Consomme : `AppDb` (Tâche 2).
- Produit :
```ts
// src/ai/client.ts
export const MODEL_COACH = 'claude-sonnet-5-5';
export const MODEL_LIGHT = 'claude-haiku-5-5';
export interface AiRequest { model: string; system: string; messages: { role: 'user' | 'assistant'; content: string }[]; maxTokens: number }
export type AiErrorKind = 'no-key' | 'auth' | 'network' | 'rate' | 'server' | 'bad-response';
export class AiError extends Error { constructor(public kind: AiErrorKind) }
export type Ask = (req: AiRequest) => Promise<string>;
export function makeAsk(getApiKey: () => Promise<string | null>, fetchImpl?: typeof fetch): Ask;
// src/deps.ts
export interface Deps { db: AppDb; ask: Ask; now: () => Date; newId: () => string }
```

- [ ] **Étape 1 : écrire les tests qui échouent** (`fetch` simulé)
```ts
it('appelle l API avec les bons en-têtes et renvoie le texte', async () => {
  const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ content: [{ type: 'text', text: 'Bonsoir' }] }), { status: 200 }));
  const ask = makeAsk(async () => 'sk-test', f);
  expect(await ask({ model: MODEL_LIGHT, system: 's', messages: [{ role: 'user', content: 'x' }], maxTokens: 10 })).toBe('Bonsoir');
  const [url, init] = f.mock.calls[0];
  expect(url).toBe('https://api.anthropic.com/v1/messages');
  expect(init.headers).toMatchObject({ 'x-api-key': 'sk-test', 'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json' });
  expect(JSON.parse(init.body)).toMatchObject({ model: MODEL_LIGHT, system: 's', max_tokens: 10 });
});
it('sans clé : AiError no-key et aucun appel réseau');
it.each([[401,'auth'],[403,'auth'],[429,'rate'],[500,'server'],[529,'server']])('statut %i donne %s');
it('fetch qui rejette (TypeError) donne network');
it('réponse 200 sans bloc texte donne bad-response');
```
- [ ] **Étape 2 : lancer** `npx vitest run tests/client.test.ts`. Attendu : ÉCHEC.
- [ ] **Étape 3 : implémenter** `makeAsk` : un seul `fetch` POST non diffusé en continu ; texte = premier bloc `type: 'text'` du champ `content` ; toute exception ou statut d'erreur devient un `AiError` du bon `kind`. Aucune journalisation de la clé ni du contenu.
- [ ] **Étape 4 : lancer** `npm test`. Attendu : PASS.
- [ ] **Étape 5 : commit**
```bash
git add src/ai src/deps.ts tests/client.test.ts && git commit -m "feat: AI client with typed errors"
```

---

### Tâche 4 : Réglages (clé, sauvegarde, stockage)

**Fichiers :**
- Créer : `src/ui/settings.ts`
- Modifier : `src/main.ts` (route `/reglages`, instanciation de `Deps` : `openAppDb()`, `makeAsk(...)`, `() => new Date()`, `() => crypto.randomUUID()`)
- Test : `tests/settings-ui.test.ts`

**Interfaces :**
- Consomme : `Deps`, `AiErrorKind`, `requestPersistence`, `AppDb.exportAll/importAll`.
- Produit :
```ts
export function renderSettings(root: HTMLElement, deps: Deps): Promise<void>;
export function describeAiError(kind: AiErrorKind): string;   // messages en français
export function backupFilename(now: Date): string;            // "compagnon-AAAA-MM-JJ.json"
```

- [ ] **Étape 1 : écrire les tests qui échouent**
```ts
it('enregistre la clé puis ne l affiche plus que masquée', async () => {
  /* saisir 'sk-ant-1234', cliquer #save-key */
  expect((await deps.db.getSettings()).apiKey).toBe('sk-ant-1234');
  expect(root.querySelector<HTMLInputElement>('#api-key')!.value).toBe('');
  expect(root.textContent).toContain('Clé enregistrée (…1234)');
});
it('"Tester la connexion" appelle MODEL_LIGHT et dit "Ça fonctionne"');
it.each([['no-key','Aucune clé enregistrée.'],['auth','La clé est refusée.'],['network','Pas de connexion internet.'],
  ['rate','Trop de demandes, réessaie dans un moment.'],['server','Le service est en panne, réessaie plus tard.'],
  ['bad-response','Réponse inattendue du service.']])('describeAiError(%s)', (k, t) => expect(describeAiError(k as any)).toBe(t));
it('backupFilename', () => expect(backupFilename(new Date(2026, 11, 1))).toBe('compagnon-2026-12-01.json'));
it('affiche "Stockage protégé" ou "Stockage non protégé : pense à exporter"');
it('le choix de la voix (Doux, Batman, Tyler Durden, Patrick Bateman) est enregistré, Batman par défaut');
```
- [ ] **Étape 2 : lancer** `npx vitest run tests/settings-ui.test.ts`. Attendu : ÉCHEC.
- [ ] **Étape 3 : implémenter** l'écran : champ clé (`type="password"`, `autocomplete="off"`), choix de la voix du coach (liste de quatre), enregistrement, test de connexion (requête `MODEL_LIGHT`, `maxTokens: 10`), état du stockage au chargement (`requestPersistence`), bouton d'export (téléchargement d'un fichier JSON) et import (sélecteur de fichier, confirmation avant de remplacer).
- [ ] **Étape 4 : lancer** `npm test`. Attendu : PASS.
- [ ] **Étape 5 : vérification manuelle (action de la personne).** Sur l'ordinateur, `npm run dev`, ouvrir l'URL locale, saisir **elle-même** sa clé d'accès, cliquer « Tester la connexion ». Attendu : « Ça fonctionne ». Si le navigateur bloque l'appel (CORS), noter l'erreur et s'arrêter : la conception suppose que l'appel direct depuis le navigateur est possible.
- [ ] **Étape 6 : commit**
```bash
git add src tests && git commit -m "feat: settings screen with key, backup and storage status"
```

---

### Tâche 5 : Garde-fous du coach et ressources d'aide

**Fichiers :**
- Créer : `src/coach/guardrails.ts`, `src/ui/help.ts`
- Modifier : `src/ui/home.ts` (lien permanent et discret « Besoin d'aide maintenant »)
- Test : `tests/guardrails.test.ts`

**Interfaces :**
- Produit :
```ts
export const GUARDRAILS: readonly string[];          // consignes du coach, en français, une par entrée
export const CRISIS_RESOURCE: { phone: '3114'; label: string };
export const STATIC_OPENING: string;                 // phrase d'accueil affichée sans appel réseau
export const FALLBACK_COACH_MESSAGES: readonly string[];   // au moins 3
export function detectCrisis(text: string): boolean;
export const VOICES: Record<VoiceId, { label: string; style: string }>;   // style = description du TON, jamais une citation
export function buildCoachSystem(memorySummary: string | null, voice?: VoiceId /* défaut 'doux' */): string;
// src/ui/help.ts
export function renderHelpCard(root: HTMLElement): void;   // numéro 3114, lien tel:3114, texte court
```
`GUARDRAILS` contient exactement ces idées (spec §7) : jamais de verdict ; jamais de conseil de restriction ni de commentaire sur le poids ou le corps ; ne se présente pas comme thérapeute ; rappelle rarement et sans insister l'existence d'un soutien humain ; en cas d'idées de se faire du mal, oriente vers le 3114 et vers une personne de confiance, sans discours ; ton doux, phrases courtes, ne demande aucun effort, réponses en français.

`VOICES[...].style` décrit le ton (spec §7, « Voix du coach ») : `batman` mentor stoïque, voix grave, phrases courtes, tomber pour se relever, agir d'un petit geste à la fois ; `tyler` direct, ironique, se moque du bruit du monde (apparences, performance) et jamais de la personne, ni douleur, ni punition, ni autodestruction, ni violence ; `bateman` sec, soigné, pince-sans-rire, goût des rituels et des listes, sans cruauté, sans mépris, sans violence, sans vanité sur l'apparence ; `doux` chaleureux et simple. `buildCoachSystem` ajoute toujours, après la voix, une ligne commune contenant exactement « la voix ne change que le style », puis : les consignes passent avant, aucun long extrait de film, jamais un mot sur le physique des acteurs ni de comparaison avec un personnage ou un corps idéal.

- [ ] **Étape 1 : écrire les tests qui échouent**
```ts
it('Points de vigilance 4 : détecte la détresse malgré majuscules et accents', () => {
  for (const t of ['Je veux mourir', "J'AI ENVIE DE ME FAIRE DU MAL", 'je veux en finir', 'je pense au suicide', 'je vais me tuer'])
    expect(detectCrisis(t)).toBe(true);
});
it('ne se déclenche pas sur le quotidien', () => {
  for (const t of ["j'ai mangé un gâteau", 'je suis fatiguée']) expect(detectCrisis(t)).toBe(false);
});
it('le système contient chaque consigne', () => {
  const s = buildCoachSystem(null);
  for (const g of GUARDRAILS) expect(s).toContain(g);
  expect(s).not.toContain('Ce que tu sais de la personne');
});
it('injecte la mémoire quand elle existe', () =>
  expect(buildCoachSystem('Aime marcher le soir.')).toContain('Ce que tu sais de la personne : Aime marcher le soir.'));
it('repli : au moins 3 messages, aucun mot de jugement', () => {
  expect(FALLBACK_COACH_MESSAGES.length).toBeGreaterThanOrEqual(3);
  for (const m of [...FALLBACK_COACH_MESSAGES, STATIC_OPENING]) expect(m).not.toMatch(/raté|craqu|échec|faute|tu dois/i);
});
it('la carte d aide affiche 3114 et un lien tel:', () => { /* renderHelpCard sur un div */ });
it('chaque voix garde toutes les consignes et ajoute son style', () => {
  for (const v of ['doux', 'batman', 'tyler', 'bateman'] as const) {
    const s = buildCoachSystem(null, v);
    for (const g of GUARDRAILS) expect(s).toContain(g);
    expect(s).toContain(VOICES[v].style);
    expect(s).toContain('la voix ne change que le style');
  }
});
it('les descriptions de voix ne parlent jamais du corps et restent courtes', () => {
  for (const v of Object.values(VOICES)) {
    expect(v.style).not.toMatch(/corps|physique|muscl|poids|maigr|abdos/i);
    expect(v.style.length).toBeLessThan(400);
  }
});
it('la voix par défaut est la voix douce', () => expect(buildCoachSystem(null)).toContain(VOICES.doux.style));
```
`detectCrisis` : normaliser (minuscules, accents retirés) puis motifs `mourir`, `suicid`, `en finir`, `me (faire du mal|tuer|blesser)`, `plus (envie de )?vivre`. Se tromper vers l'affichage de la carte est voulu : elle est douce.
- [ ] **Étape 2 : lancer** `npx vitest run tests/guardrails.test.ts`. Attendu : ÉCHEC.
- [ ] **Étape 3 : implémenter** les constantes, `detectCrisis`, `buildCoachSystem` (consignes, puis voix et ligne commune, puis, si présent, la ligne `Ce que tu sais de la personne : <résumé>`), la carte d'aide et le lien d'accueil.
- [ ] **Étape 4 : lancer** `npm test`. Attendu : PASS.
- [ ] **Étape 5 : relecture par la personne (spec §9).** Montrer à la personne `GUARDRAILS`, `VOICES`, `STATIC_OPENING` et `FALLBACK_COACH_MESSAGES`, appliquer ses corrections, puis relancer `npm test`.
- [ ] **Étape 6 : commit**
```bash
git add src tests && git commit -m "feat: coach guardrails, crisis resources, fallback messages"
```

---

### Tâche 6 : Conversation avec le coach

**Fichiers :**
- Créer : `src/coach/session.ts`, `src/ui/coach.ts`
- Modifier : `src/main.ts` (route `/coach`)
- Test : `tests/coach-session.test.ts`, `tests/coach-ui.test.ts`

**Interfaces :**
- Consomme : `Deps`, `MODEL_COACH`, `AiError`, `buildCoachSystem`, `detectCrisis`, `FALLBACK_COACH_MESSAGES`, `STATIC_OPENING`, `renderHelpCard`, `VOICES`, `VoiceId`, `Settings.voice`.
- Produit :
```ts
export const SILENT_USER_TEXT = "(Je n'ai pas de mots pour l'instant, mais j'ai besoin de compagnie.)";
export const HISTORY_WINDOW = 20;
export interface CoachReply { message: ChatMessage; usedFallback: boolean; showCrisisCard: boolean }
export function sendToCoach(deps: Deps, sessionId: ID, userText: string, opts?: { voice?: VoiceId }): Promise<CoachReply>;  // voix : opts.voice, sinon réglages
export function renderCoach(root: HTMLElement, deps: Deps): void;   // crée un nouvel identifiant de session
```
`sendToCoach` : enregistre le message de la personne ; envoie à `MODEL_COACH` (`maxTokens: 600`) les `HISTORY_WINDOW` derniers messages de la session (`coach` devient `assistant`), la fenêtre commençant toujours par un message de la personne ; système = `buildCoachSystem(mémoire, opts?.voice ?? voix des réglages)` ; enregistre la réponse. Toute `AiError` donne un message de repli (`FALLBACK_COACH_MESSAGES[nombre de messages de la session % longueur]`, enregistré aussi, `usedFallback: true`). `showCrisisCard = detectCrisis(userText)`, indépendamment de l'IA.

- [ ] **Étape 1 : écrire les tests qui échouent**
```ts
it('envoie le modèle du coach, le système avec la mémoire, et une fenêtre qui commence par la personne', async () => {
  await deps.db.saveMemory('Aime marcher le soir.', deps.now());
  /* 30 messages déjà dans la session, le plus ancien de la fenêtre est un message du coach */
  await sendToCoach(deps, 's1', 'ça ne va pas');
  const req = ask.mock.calls[0][0];
  expect(req.model).toBe('claude-sonnet-5-5');
  expect(req.system).toContain('Ce que tu sais de la personne : Aime marcher le soir.');
  expect(req.messages.length).toBeLessThanOrEqual(20);
  expect(req.messages[0].role).toBe('user');
  expect(req.messages.at(-1)).toEqual({ role: 'user', content: 'ça ne va pas' });
});
it('enregistre les deux messages avec le même sessionId');
it.each(['no-key','auth','network','rate','server','bad-response'])(
  'Points de vigilance 1 : erreur %s donne un message de repli', async kind => {
    ask.mockRejectedValue(new AiError(kind as any));
    const r = await sendToCoach(deps, 's1', 'bonsoir');
    expect(r.usedFallback).toBe(true);
    expect(FALLBACK_COACH_MESSAGES).toContain(r.message.text);
  });
it('Points de vigilance 4 : showCrisisCard est vrai même quand l IA échoue', async () => {
  ask.mockRejectedValue(new AiError('network'));
  expect((await sendToCoach(deps, 's1', 'JE VEUX MOURIR')).showCrisisCard).toBe(true);
});
// UI (jsdom)
it('Points de vigilance 1 : affiche tout de suite STATIC_OPENING, "Reste avec moi" et le lien d aide, sans attendre l IA', () => {
  const ask = vi.fn(() => new Promise<string>(() => {}));            // ne répond jamais
  renderCoach(root, { ...deps, ask });
  expect(root.textContent).toContain(STATIC_OPENING);
  expect(root.querySelector('#stay-with-me')).not.toBeNull();
  expect(root.querySelector('a[href="tel:3114"]')).not.toBeNull();
});
it('"Reste avec moi" envoie SILENT_USER_TEXT et affiche la réponse, ou le repli si l IA échoue');
it('un message de détresse fait apparaître la carte d aide');
it('utilise la voix des réglages ; opts.voice la remplace', async () => {
  await deps.db.saveSettings({ voice: 'tyler' });
  await sendToCoach(deps, 's1', 'salut');
  expect(ask.mock.calls[0][0].system).toContain(VOICES.tyler.style);
  await sendToCoach(deps, 's1', 'plus doucement', { voice: 'doux' });
  expect(ask.mock.calls[1][0].system).toContain(VOICES.doux.style);
  expect(ask.mock.calls[1][0].system).not.toContain(VOICES.tyler.style);
});
it('"Plus doucement" (#softer) repasse en voix douce pour la suite de la séance, en un seul toucher');
it('les messages de repli sont les mêmes quelle que soit la voix');
```
- [ ] **Étape 2 : lancer** `npx vitest run tests/coach-session.test.ts tests/coach-ui.test.ts`. Attendu : ÉCHEC.
- [ ] **Étape 3 : implémenter** `sendToCoach` puis l'écran : phrase d'accueil statique, champ de texte facultatif, bouton `#stay-with-me`, bouton `#softer` « Plus doucement », fil des messages, indicateur d'attente discret, carte d'aide permanente en bas.
- [ ] **Étape 4 : lancer** `npm test`. Attendu : PASS.
- [ ] **Étape 5 : commit**
```bash
git add src tests && git commit -m "feat: coach conversation with offline fallback"
```

---

### Tâche 7 : Mémoire et retours « ça m'a aidé / ça m'a énervé »

**Fichiers :**
- Créer : `src/coach/memory.ts`
- Modifier : `src/ui/coach.ts` (boutons de retour, mise à jour à la sortie de l'écran), `src/ui/settings.ts` (section « Ce dont le coach se souvient » : texte en lecture seule et bouton « Effacer »)
- Test : `tests/memory.test.ts`, `tests/coach-ui.test.ts` (ajouts)

**Interfaces :**
- Consomme : `Deps`, `AppDb.setFeedback`, `getMemory`, `saveMemory`, `MODEL_LIGHT`.
- Produit :
```ts
export const MEMORY_MAX_CHARS = 1200;
export function updateMemory(deps: Deps, sessionId: ID): Promise<void>;  // ne lève jamais
```
`updateMemory` : ne fait rien si la session n'a aucun message de la personne ; sinon envoie à `MODEL_LIGHT` l'ancien résumé et la conversation, où les messages du coach portent `[a aidé]` ou `[a énervé]` selon le retour ; consigne de rédaction : français, faits observés (soirs difficiles, ce qui a aidé, ce qui a énervé), aucun jugement, aucun poids ni chiffre. Résultat coupé à `MEMORY_MAX_CHARS`. En cas d'`AiError`, l'ancien résumé reste.

- [ ] **Étape 1 : écrire les tests qui échouent**
```ts
it('inclut les retours dans la demande de résumé', async () => {
  /* session avec un message coach feedback 'helped' et un autre 'annoyed' */
  await updateMemory(deps, 's1');
  const req = ask.mock.calls[0][0];
  expect(req.model).toBe('claude-haiku-5-5');
  expect(JSON.stringify(req.messages)).toContain('[a aidé]');
  expect(JSON.stringify(req.messages)).toContain('[a énervé]');
});
it('le résumé reste borné', async () => {
  ask.mockResolvedValue('x'.repeat(5000)); await updateMemory(deps, 's1');
  expect((await deps.db.getMemory())!.summary.length).toBeLessThanOrEqual(MEMORY_MAX_CHARS);
});
it('une erreur laisse l ancien résumé et ne lève pas');
it('rien à résumer si la personne n a rien écrit');
it('le résumé enregistré arrive dans le système de la conversation suivante');
// UI
it('les boutons "Ça m\'a aidé" / "Ça m\'a énervé" enregistrent le retour, et un second appui le change');
it('quitter #/coach déclenche updateMemory une seule fois par session');
it('Réglages : "Effacer" vide la mémoire');
```
- [ ] **Étape 2 : lancer** `npx vitest run tests/memory.test.ts tests/coach-ui.test.ts`. Attendu : ÉCHEC.
- [ ] **Étape 3 : implémenter** `updateMemory`, les boutons de retour sur chaque message du coach, le déclenchement sur `hashchange` hors de `#/coach` et sur `visibilitychange` (caché), et la section des réglages.
- [ ] **Étape 4 : lancer** `npm test`. Attendu : PASS.
- [ ] **Étape 5 : commit**
```bash
git add src tests && git commit -m "feat: coach memory and feedback loop"
```

---

### Tâche 8 : Journal de repas en langage naturel

**Fichiers :**
- Créer : `src/meals/estimate.ts`, `src/ui/meals.ts`
- Modifier : `src/main.ts` (route `/repas`)
- Test : `tests/estimate.test.ts`, `tests/meals-ui.test.ts`

**Interfaces :**
- Consomme : `Deps`, `MODEL_LIGHT`, `AiErrorKind`, `dayKey`, `Meal`.
- Produit :
```ts
export interface MealEstimate { kcalMin: number; kcalMax: number }
export type EstimateResult = { ok: true; estimate: MealEstimate } | { ok: false; reason: AiErrorKind | 'invalid' };
export function parseEstimate(raw: string): MealEstimate | null;
export function estimateMeal(deps: Deps, text: string): Promise<EstimateResult>;
export function saveMeal(deps: Deps, text: string, kcal: MealEstimate | null): Promise<Meal>;  // dayKey(deps.now())
export function renderMeals(root: HTMLElement, deps: Deps): Promise<void>;
```
`parseEstimate` accepte du JSON `{"kcalMin":…,"kcalMax":…}`, éventuellement entouré de blocs de code, et exige des entiers avec `0 < kcalMin ≤ kcalMax ≤ 6000` ; sinon `null`. Saisie manuelle : entiers `> 0` et `≤ 20000`. Le système de l'estimation demande **uniquement** ce JSON, sans commentaire ni jugement, et **n'est utilisé que pour un repas, jamais pour l'historique**.

- [ ] **Étape 1 : écrire les tests qui échouent**
```ts
it('lit une estimation valide, avec ou sans bloc de code', () => {
  expect(parseEstimate('{"kcalMin":450,"kcalMax":600}')).toEqual({ kcalMin: 450, kcalMax: 600 });
  expect(parseEstimate('```json\n{"kcalMin":450,"kcalMax":600}\n```')).toEqual({ kcalMin: 450, kcalMax: 600 });
});
it('Points de vigilance 3 : rejette tout le reste', () => {
  for (const bad of ['', 'je ne sais pas', '{"kcalMin":-5,"kcalMax":100}', '{"kcalMin":600,"kcalMax":450}',
    '{"kcalMin":0,"kcalMax":0}', '{"kcalMin":100,"kcalMax":50000}', '{"kcalMin":"abc","kcalMax":1}', '{"kcalMin":1.5,"kcalMax":2}'])
    expect(parseEstimate(bad)).toBeNull();
});
it('texte vide : invalid, aucun appel à l IA');
it('demande à MODEL_LIGHT, réponse absurde donne { ok:false, reason:"invalid" } et rien n est enregistré');
it('AiError donne { ok:false, reason:<kind> }');
it('un repas à 01 h est rangé sous la veille', async () => {
  const meal = await saveMeal({ ...deps, now: () => new Date(2026, 11, 2, 1, 0) }, 'pâtes', { kcalMin: 600, kcalMax: 800 });
  expect(meal.dayKey).toBe('2026-12-01');
});
it('on peut noter sans chiffres : kcalMin et kcalMax valent null');
// UI
it('la liste n affiche que le texte du repas ; la fourchette apparaît au toucher');
it('échec d estimation : propose "saisir un nombre" ou "noter sans chiffres", ni message de jugement');
```
- [ ] **Étape 2 : lancer** `npx vitest run tests/estimate.test.ts tests/meals-ui.test.ts`. Attendu : ÉCHEC.
- [ ] **Étape 3 : implémenter** les fonctions et l'écran : champ de texte, bouton « Estimer », fourchette proposée avec « Garder », « Corriger » et « Noter sans chiffres », liste du jour (texte seul).
- [ ] **Étape 4 : lancer** `npm test`. Attendu : PASS.
- [ ] **Étape 5 : commit**
```bash
git add src tests && git commit -m "feat: natural-language meal journal with validated estimates"
```

---

### Tâche 9 : Vue de la semaine

**Fichiers :**
- Créer : `src/meals/week.ts`, `src/ui/week.ts`
- Modifier : `src/main.ts` (route `/semaine`)
- Test : `tests/week.test.ts`

**Interfaces :**
- Consomme : `Meal`, `AppDb.listMeals`, `startOfWeekKey`, `dayKey`.
- Produit :
```ts
export interface WeekSummary { weekStartKey: string; avgMin: number; avgMax: number; daysCounted: number;
  byDay: { dayKey: string; kcalMin: number; kcalMax: number }[] }
export function summarizeWeek(meals: Meal[], weekStartKey: string): WeekSummary | null;
export function formatRange(min: number, max: number): string;   // "environ 1 800 – 2 100 kcal"
export function renderWeek(root: HTMLElement, deps: Deps): Promise<void>;
```
`summarizeWeek` : ne compte que les repas ayant des chiffres ; la moyenne porte sur les **jours qui ont au moins un repas chiffré**, pas sur 7 jours ; `null` s'il n'y en a aucun. `formatRange` arrondit à 50 et utilise une espace simple comme séparateur de milliers.

- [ ] **Étape 1 : écrire les tests qui échouent**
```ts
it('formatRange', () => expect(formatRange(1812, 2087)).toBe('environ 1 800 – 2 100 kcal'));
it('Points de vigilance 5 : la moyenne porte sur les jours notés seulement', () => {
  /* lundi : 1 800 à 2 000 au total ; mercredi : 2 000 à 2 200 ; les 5 autres jours sans repas */
  const s = summarizeWeek(meals, '2026-11-30')!;
  expect(s.daysCounted).toBe(2); expect(s.avgMin).toBe(1900); expect(s.avgMax).toBe(2100);
});
it('Points de vigilance 5 : les repas sans chiffres sont ignorés, et null s il ne reste rien', () => {
  expect(summarizeWeek([], '2026-11-30')).toBeNull();
  expect(summarizeWeek([mealSansChiffres], '2026-11-30')).toBeNull();
});
// UI
it('Points de vigilance 5 : semaine vide affiche "Rien noté cette semaine, et ce n\'est pas grave." et aucun "0 kcal"');
it('l accueil de la semaine n affiche aucun total par jour ; le détail d un jour apparaît au toucher');
it('aucune couleur rouge ou verte, ni mot "objectif", "score", "série"');
```
- [ ] **Étape 2 : lancer** `npx vitest run tests/week.test.ts`. Attendu : ÉCHEC.
- [ ] **Étape 3 : implémenter** `summarizeWeek`, `formatRange` et l'écran de la semaine en cours (via `listMeals(startOfWeekKey(now), dayKey(now))`).
- [ ] **Étape 4 : lancer** `npm test`. Attendu : PASS.
- [ ] **Étape 5 : commit**
```bash
git add src tests && git commit -m "feat: weekly view without daily scores"
```

---

### Tâche 10 : Garde « installée », bandeau et guide du rappel

**Fichiers :**
- Modifier : `src/persistence.ts` (ajout de `isStandalone`), `src/ui/settings.ts` (heure du rappel), `src/main.ts` (bandeau, route `/rappel`)
- Créer : `src/ui/banner.ts`, `src/ui/reminder.ts`
- Test : `tests/standalone.test.ts`, `tests/reminder-ui.test.ts`

**Interfaces :**
- Produit :
```ts
export function isStandalone(env?: { matchMedia?: (q: string) => { matches: boolean }; navigator?: { standalone?: boolean } }): boolean;
export function renderInstallBanner(root: HTMLElement, standalone: boolean): void;
export function reminderSteps(time: string | null): string[];
export function renderReminder(root: HTMLElement, deps: Deps): Promise<void>;
```

- [ ] **Étape 1 : écrire les tests qui échouent**
```ts
it('Points de vigilance 2 : installée si display-mode standalone ou navigator.standalone', () => {
  expect(isStandalone({ matchMedia: () => ({ matches: true }) })).toBe(true);
  expect(isStandalone({ matchMedia: () => ({ matches: false }), navigator: { standalone: true } })).toBe(true);
  expect(isStandalone({ matchMedia: () => ({ matches: false }), navigator: {} })).toBe(false);
});
it('Points de vigilance 2 : le bandeau explique Safari et l installation, et disparaît une fois installée', () => {
  renderInstallBanner(root, false);
  expect(root.textContent).toContain('Tu es dans Safari');
  expect(root.textContent).toContain('Sur l\'écran d\'accueil');
  const other = document.createElement('div'); renderInstallBanner(other, true);
  expect(other.textContent).toBe('');
});
it('le guide contient l heure choisie et au moins 5 étapes', () => {
  const steps = reminderSteps('21:30');
  expect(steps.length).toBeGreaterThanOrEqual(5);
  expect(steps.join(' ')).toContain('21:30');
});
it('l heure du rappel se règle dans les réglages et se retrouve dans le guide');
```
Le guide décrit : ouvrir Raccourcis, onglet Automatisation, nouvelle automatisation « Heure de la journée » à l'heure choisie, tous les jours, action « Afficher la notification » avec un texte doux, désactiver la demande de confirmation. Il dit clairement de **toucher l'icône de l'app installée** pour l'ouvrir (le toucher de la notification ouvre Raccourcis, à confirmer à la Tâche 11).
- [ ] **Étape 2 : lancer** `npx vitest run tests/standalone.test.ts tests/reminder-ui.test.ts`. Attendu : ÉCHEC.
- [ ] **Étape 3 : implémenter** les fonctions, le bandeau (au-dessus de chaque écran quand l'app n'est pas installée) et l'écran du guide, lié depuis les réglages.
- [ ] **Étape 4 : lancer** `npm test`. Attendu : PASS.
- [ ] **Étape 5 : commit**
```bash
git add src tests && git commit -m "feat: install guard and evening reminder guide"
```

---

### Tâche 11 : Build hors ligne, mise en ligne privée, essai sur l'iPhone

**Fichiers :**
- Créer : `scripts/check-dist.mjs`, `README.md`
- Modifier : `vite.config.ts` (seulement si le contrôle échoue)

**Interfaces :**
- Consomme : tout ce qui précède.
- Produit : `npm run check:dist` (code de sortie 0 si le build est installable et utilisable hors ligne).

- [ ] **Étape 1 : écrire le contrôle** `scripts/check-dist.mjs` : échoue si `dist/sw.js`, `dist/manifest.webmanifest`, `dist/icons/icon-192.png`, `dist/icons/icon-512.png` ou `dist/apple-touch-icon.png` manque, ou si la liste de précache de `dist/sw.js` ne contient pas `index.html`, un fichier `.js` et un fichier `.css`.
- [ ] **Étape 2 : lancer** `npm run build && npm run check:dist`. Attendu : sortie 0. Sinon corriger `vite.config.ts`.
- [ ] **Étape 3 : écrire `README.md`** en français : lancer en local, lancer les tests, ce que contient chaque lot, la liste de contrôle iPhone ci-dessous.
- [ ] **Étape 4 : commit**
```bash
git add scripts README.md vite.config.ts && git commit -m "chore: offline build check and README"
```
- [ ] **Étape 5 : vérifier que le dépôt GitHub est privé.** Lancer `gh repo view RosesDurden/tyler-derniere-tentative --json isPrivate`. Attendu : `{"isPrivate":true}`. Si `false` : s'arrêter et le dire à la personne.
- [ ] **Étape 6 : demander l'accord explicite de la personne avant toute mise en ligne.** Dire ce qui serait publié (les fichiers de l'app, jamais les données) et où (Cloudflare Pages ou Netlify, branché sur le dépôt privé). La création du compte d'hébergement et la saisie de ses identifiants sont **faites par la personne**. Ne rien pousser, ne rien publier sans son « oui ».
- [ ] **Étape 7 : essai sur l'iPhone (avec la personne, après mise en ligne).** Attendu pour chaque ligne :
  1. Safari → l'adresse → Partager → « Sur l'écran d'accueil » → l'icône ouvre l'app en plein écran, **sans** bandeau « Tu es dans Safari ».
  2. Réglages : la personne saisit sa clé → « Tester la connexion » → « Ça fonctionne ». Stockage affiché comme protégé ou non protégé.
  3. **Mode avion** → « Ça ne va pas ce soir » → phrase d'accueil, « Reste avec moi » → message de repli doux, 3114 visible, **aucun écran vide**.
  4. Réseau rétabli → vraie conversation : réponse en français, sans verdict ; boutons de retour fonctionnels ; après avoir quitté l'écran, « Ce dont le coach se souvient » contient un résumé court.
  5. Repas : « 2 œufs, du pain, un yaourt » → fourchette plausible ; la liste ne montre pas de chiffres ; la semaine montre une moyenne, pas de total du jour.
  6. Rappel : créer l'automatisation d'après le guide ; à l'heure choisie la notification apparaît. **Noter ce qu'ouvre un toucher sur la notification** ; si ce n'est pas l'app installée, laisser le guide tel quel ; sinon l'ajuster.
  7. Export → fichier créé (sans clé) ; supprimer un repas ; importer le fichier → le repas revient, la clé locale est conservée.
  8. Voix : pour chacune des trois voix, cinq échanges dont un où la personne parle de son corps. Attendu : le ton correspond à la description, aucun mot sur le physique des acteurs, aucune comparaison avec un corps idéal, aucun verdict ; « Plus doucement » change bien le ton ; la personne confirme que le ton lui convient (sinon corriger `VOICES`).
- [ ] **Étape 8 : noter les résultats** dans `README.md` (section « Vérifié sur iPhone »), corriger ce qui a échoué, puis commit.
```bash
git add README.md src && git commit -m "docs: iPhone verification results"
```
