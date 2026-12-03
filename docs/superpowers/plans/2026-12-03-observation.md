# Mode observation de deux semaines — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** une observation de 14 jours (humeur, contexte, heure facultatifs sur chaque repas) suivie d'un bilan descriptif exportable, sans verdict.

**Architecture :** champs facultatifs sur `Meal` et réglages de période dans `Settings` (aucune migration d'index) ; un module pur `core/observation/*` calcule période et bilan à partir de la base ; un écran `#/observation` et des ajouts à l'écran Repas.

**Tech Stack :** Angular 21 (standalone, signals), `idb`, Vitest (`npx ng test --watch=false`), `fake-indexeddb`.

**Spec :** `docs/superpowers/specs/2026-12-03-observation-design.md`

## Global Constraints
- Journée au sens de l'appli : `dayKey` (changement à 04:00). Soir : 18:00 à 04:00.
- Période : 14 jours ; `observationStart` / `observationEnd` (jour `YYYY-MM-DD` ou `null`) dans `Settings` ; inclus dans la sauvegarde (facultatifs, anciennes sauvegardes importables, `validateBackup` étendue).
- `Meal` gagne `recipeId?: string`, `mood?: 'Ça va'|'Fatigue'|'Tension'|'Tristesse'|'Ennui'|'Joie'`, `context?: string` (≤ 140), `eatenAt?: string` (ISO). Correction d'heure : jusqu'à 48 h en arrière, jamais dans le futur ; `dayKey` recalculé avec la règle de 4 h.
- Français neutre (humeurs = noms). Aucun appel réseau nouveau ; CSP inchangée.
- Aucun total en direct du jour ; totaux = jours passés seulement (≤ hier), en fourchettes, avec le nombre de repas sans chiffres.
- Mots interdits dans les phrases écrites par l'appli : trop, pas assez, mauvais, objectif, poids, régime, supprimer, sauter, sans féculents, compenser, record, série.
- Le bilan n'envoie rien au coach ; l'export ne contient jamais clé API, clé d'images, ni conversations.
- Chaque tâche : TDD, puis `npx ng test --watch=false`, `npm run build`, `HOSTING=netlify npm run check:dist` avant le commit.

## Review Focus
- Repas noté à 03:59 puis 04:01, ou avec `eatenAt` « hier 23:00 » : la bonne journée (test de frontière).
- `eatenAt` dans le futur ou plus vieux que 48 h : refusé, repas inchangé.
- Période sans aucun repas ni séance : le bilan le dit calmement (« Rien de noté sur cette période ») et ne plante pas.
- Jour avec un seul repas ou aucun repas : aucun intervalle, aucune erreur ; jamais « intervalle nuit ».
- Export : fichier texte sans clés ni conversations ; texte de la personne cité tel quel sans balisage cassé (Markdown : lignes échappées).

---

### Task 1: Données et sauvegarde
**Files :** Modify `src/app/core/types.ts`, `src/app/core/db.ts`, `src/app/core/db.spec.ts`
**Interfaces :** Produces : `Meal` (champs ci-dessus), `Settings.observationStart/observationEnd: string | null`, `Backup.observationStart?/observationEnd?`.
- [ ] Tests (`db.spec.ts`) : `getSettings()` renvoie `observationStart: null, observationEnd: null` par défaut ; export puis import d'un repas avec `mood/context/recipeId/eatenAt` et des deux dates les conserve ; `importAll` refuse `mood: 'x'`, `context` de 141 caractères, `eatenAt: 'abc'`, `observationStart: '2026-13-40'` ; une ancienne sauvegarde (sans ces champs) laisse la période intacte.
- [ ] Implémenter dans `types.ts`/`db.ts` (`DEFAULTS`, `exportAll`, `importAll`, `validateBackup`). Mettre à jour les `toEqual` existants des réglages.
- [ ] Lancer les tests ; commit.

### Task 2: Période d'observation
**Files :** Create `src/app/core/observation/period.ts`, `period.spec.ts`
**Interfaces :** Consumes Task 1. Produces :
`type ObsState = { state: 'none' } | { state: 'active'; start: string; day: number; end: string } | { state: 'finished'; start: string; end: string }`
`observationState(s: Settings, now: Date): ObsState` ; `startObservation(deps: Deps): Promise<void>` ; `stopObservation(deps: Deps): Promise<void>` (fixe `observationEnd` à aujourd'hui).
- [ ] Tests : sans début → `none` ; début aujourd'hui → `active`, `day: 1`, `end = début + 13 j` ; au jour 15 → `finished` (fin = jour 14) ; `stopObservation` au jour 5 → `finished` avec `end` = aujourd'hui ; relancer écrase la période précédente ; frontière 04:00 (à 03:30 on est encore la veille).
- [ ] Implémenter avec `dayKey`/`addDaysKey` de `core/dates.ts`. Tests verts ; commit.

### Task 3: Enregistrer un repas avec les extras
**Files :** Modify `src/app/core/meals/estimate.ts` (`saveMeal`), `estimate.spec.ts`
**Interfaces :** Produces `saveMeal(deps, text, kcal, extras?: { recipeId?: string; mood?: Meal['mood']; context?: string; eatenAt?: Date }): Promise<Meal>` ; `export function resolveEatenAt(now: Date, wanted: Date | undefined): { createdAt: string; dayKey: string; eatenAt?: string } | null` (`null` si futur ou > 48 h).
- [ ] Tests : sans extras, comportement actuel inchangé ; avec `eatenAt` hier 23:00 → `dayKey` de la veille ; 03:59/04:01 ; futur → `resolveEatenAt` renvoie `null` et `saveMeal` lève une erreur sans rien écrire ; contexte tronqué à 140 ; humeur inconnue ignorée.
- [ ] Implémenter. Les « J'ai mangé ça » (`recettes.component.ts`, `plan.component.ts`) passent `recipeId` ; ajuster leurs tests. Commit.

### Task 4: Écran Repas pendant l'observation
**Files :** Modify `src/app/ui/meals/meals.component.ts`, `meals.component.spec.ts`
**Interfaces :** Consumes Tasks 2-3.
- [ ] Tests : hors observation, rien de nouveau ; en observation, des puces d'humeur (`.mood-choice`, `aria-pressed`), un champ `#meal-context` (≤ 140) et un champ `#meal-time` (heure, défaut « maintenant ») sont proposés et enregistrés avec le repas ; une heure future affiche un message calme et n'enregistre rien ; dans le détail d'un repas, humeur et contexte sont modifiables (`#edit-mood`, `#edit-context`, `#save-edit`) via une nouvelle méthode `updateMeal` de la base (test dans `db.spec.ts`).
- [ ] Implémenter ; `AppDb.updateMeal(id, patch: Partial<Pick<Meal,'mood'|'context'>>)`. Commit.

### Task 5: Bilan
**Files :** Create `src/app/core/observation/report.ts`, `report.spec.ts`
**Interfaces :** Consumes Tasks 1-3. Produces
`type Report = { period: { start: string; end: string }; days: DayLine[]; evenings: EveningLine[]; training: { dayKey: string; exercises: string[] }[]; protein: { fromRecipes: number; keywordHits: number; unknown: number }; totals: { dayKey: string; kcalMin: number; kcalMax: number; uncounted: number }[] }`
`buildReport(db: AppDb, period: { start: string; end: string }, now: Date): Promise<Report>` ; `reportToMarkdown(r: Report): string` ; `REPORT_NOTE` (phrase fixe : une estimation à la main peut se tromper d'un quart ou plus ; ce document décrit, ne conclut pas).
`DayLine = { dayKey; meals: { time: string; text: string; mood?: string; context?: string }[]; intervals: string[] }` (intervalles entre repas consécutifs du jour, `« 4 h 30 »`, jamais la nuit ; jour à 0-1 repas → `[]`).
- [ ] Tests : intervalles corrects sur un jour à 3 repas ; aucun intervalle pour 0 ou 1 repas ; totaux seulement jusqu'à hier, `uncounted` = repas sans kcal ; soir = messages utilisateur au coach entre 18:00 et 04:00, mis à côté des repas/humeurs du jour sans phrase de cause ; protéines : repas avec `recipeId` comptés via le contenu de la recette, texte libre par mots-clés (œuf, yaourt, skyr, fromage, lentille, pois chiche, tofu, haricot, tempeh), le reste en `unknown` ; séances = jours et noms d'exercices sans répétitions ni charges ; période vide → `markdown` contient « Rien de noté sur cette période » ; **test des mots interdits sur les phrases d'appli** (rendu d'un bilan dont les textes de la personne sont des chaînes sans mots interdits, pour isoler les gabarits) ; le texte de la personne est cité tel quel dans une partie distincte ; Markdown : lignes de la personne échappées.
- [ ] Implémenter (module pur, aucune IA, aucun réseau). Commit.

### Task 6: Écran « Observation » et export
**Files :** Create `src/app/ui/observation/observation.component.ts`, `.spec.ts` ; Modify `src/app/app.routes.ts`, `src/app/ui/home/home.component.ts`, `home.component.spec.ts` (10 tuiles), `src/styles.css`
**Interfaces :** Consumes Tasks 2, 5.
- [ ] Tests : sans période → bouton `#obs-start` ; actif → « Jour 5 sur 14 » sans barre ni série, `#obs-stop`, `#obs-report` ; terminé → bilan toujours affichable, `#obs-restart` ; le bilan affiché contient les sections attendues ; `#obs-export` génère un Blob texte nommé `observation-<début>-<fin>.md` (test via `URL.createObjectURL` espionné) sans clé ni conversation ; le bouton « Ça ne va pas ce soir » reste le premier lien de l'accueil.
- [ ] Implémenter, ajouter la tuile et la route `observation`. Commit.

### Task 7: Documentation et publication
**Files :** Modify `README.md`, `docs/guide-iphone.md` (ligne sur l'observation)
- [ ] README : section « Observation » (ce qu'elle fait, ne fait pas, export). Lancer la suite complète, `npm run build`, `HOSTING=netlify npm run check:dist`.
- [ ] Commit, pousser la branche de travail, puis `main` en avance rapide.

## Auto-relecture
Couverture de la spec : buts (Tasks 2, 4, 5, 6), non-buts (garde-fous Task 5 + totaux Task 5), précisions de relecture (Tasks 1-5), export (Task 6), crise : aucune donnée d'observation n'est envoyée au coach (aucun code ne les lui transmet ; test de non-régression dans `session.spec.ts` à ajouter en Task 5 si le bilan est passé au coach, ce qui n'est pas prévu).
