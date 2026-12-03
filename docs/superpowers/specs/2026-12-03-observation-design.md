# Compagnon du soir — mode « observation » de deux semaines

Date : 2026-12-03 · Statut : **à valider par la personne** · Suite de [lots 2 et 3](2026-12-02-lots-2-3-design.md) ; les principes du lot 1 (§3 non-objectifs, §4 anti-objectifs) s'appliquent.

## Intention et pourquoi
La personne veut que l'appli **observe pendant deux semaines** son alimentation et ses entraînements, **sans jugement**, puis qu'on **construise un plan ensemble** pour devenir musclée et forte et être à l'aise dans ses vêtements. Elle se fiche du poids. Elle utilise déjà MyFitnessPal (kcal, macros, objectif) et Liftoff (bibliothèque et suivi de muscu) : ils restent ses outils de chiffres et de muscu ; cette appli est « le point central » sans les doubler.

Histoire racontée par la personne (à respecter, pas à exploiter) : une longue restriction avec beaucoup de muscu et de cardio pour perdre du poids, ça a marché un temps, puis une crise, et depuis elle n'arrive plus à « redresser la barre ». Les autres la trouvent musclée ; elle se trouve grasse. Conséquence de conception : le plan à venir **ajoute de la structure, il ne retire jamais** de repas ni de féculents, et ne parle jamais de poids.

## Buts
- Lancer à la demande une observation de **14 jours** (jours au sens de l'appli : changement à 4 h).
- Pendant l'observation, noter un repas permet en plus, **facultativement** : une **humeur** et **un mot de contexte**, et de corriger l'**heure** (« c'était à… ») ; sinon l'heure est celle de la saisie (déjà enregistrée).
- À la fin (ou à tout moment), un **bilan sur demande**, purement descriptif, **exportable** pour un·e diététicien·ne ou un médecin.
- Ensuite seulement, un **plan** construit ensemble à partir du bilan (hors de ce document : voir « Plan à venir »).

## Non-buts
- Aucun objectif, aucune cible, aucune ligne de comparaison, aucun poids du corps, aucune photo.
- Aucun total en direct pour la journée en cours. Aucun verdict (« trop », « pas assez », « bonne journée »).
- Aucune suggestion de **supprimer un repas**, de **remplacer par un repas sans féculents**, de réduire, de compenser, de jeûner.
- Pas de remplacement de MyFitnessPal ni de Liftoff ; pas de rappels poussés (iPhone sans serveur).

## Anti-buts (échec même si ça marche techniquement)
- L'observation devient un nouvel outil de contrôle ou de surveillance de soi.
- Le bilan est lu comme une note ou un reproche.
- Le plan pousse, même doucement, vers la restriction.

## Décisions
1. **Approche choisie par la personne : mode d'observation qui s'ajoute à l'existant** (pas de rappels planifiés, pas de journal guidé du soir).
2. **Lancement et arrêt par la personne** (écran dédié « Observation » ; démarrer, arrêter, relancer). Jours écoulés affichés sobrement (« jour 5 sur 14 »), pas de barre de réussite, pas de série.
3. **Données :** un repas gagne trois champs facultatifs : `mood` (une valeur parmi quelques noms : « Ça va », « Fatigue », « Tension », « Tristesse », « Ennui », « Joie »), `context` (≤ 140 caractères), `eatenAt` (heure corrigée, sinon `createdAt`). Un réglage `observationStart` (jour de début ou `null`). La sauvegarde les inclut (champs facultatifs, anciennes sauvegardes importables, validation étendue, aucune migration d'index).
4. **Français neutre** : les humeurs sont des noms, pas des adjectifs accordés.
5. **Total estimé** (décidé avec la personne) : somme des fourchettes déjà notées (« environ X à Y kcal »), **jours passés seulement** (jusqu'à hier), en indiquant combien de repas sont notés sans chiffres et donc non comptés, avec la mention « estimation ». Présent dans le bilan, et dans une liste « jours passés » ; **jamais** pour aujourd'hui, jamais comparé à un objectif.
6. **Contenu du bilan (descriptif, sur demande) :**
   - horaires des repas jour par jour (une ligne par jour) et, **sur demande expresse de la personne**, **les intervalles entre chaque repas consécutif d'une même journée** (du premier au dernier repas noté ; ni la nuit, ni les jours sans repas noté, ni les jours à un seul repas) ; présentés comme une information, sans classement, sans « plus long », sans commentaire ;
   - repas notés avec humeur / contexte ;
   - **ce qui précède les soirées difficiles** : les jours où le coach a été ouvert le soir, afficher à côté les repas, intervalles et humeurs de la journée, **sans lien de cause affirmé** ;
   - **entraînements** : jours et exercices notés (descriptif, **sans** série, record ni comparaison) ;
   - **repères protéines, approximatifs et étiquetés comme tels** : pour les repas issus des recettes (étiquettes « protéines »), compter ceux qui en contiennent ; pour le texte libre, repères par mots-clés (œufs, laitages, légumineuses, tofu…), sans IA. Les repas non reconnus sont comptés à part, jamais présentés comme « sans protéines ».
   - une phrase fixe : une estimation faite à la main peut se tromper d'un quart ou plus ; ce document décrit, ne conclut pas.
7. **Export :** fichier texte (Markdown) généré localement, partageable ; contient le bilan, jamais la clé API ni les clés d'images, ni les conversations avec le coach.
8. **Garde-fous de texte :** le bilan est du texte local déterministe (pas d'IA) ; test automatique qui interdit « trop », « pas assez », « mauvais », « objectif », « poids », « régime », « supprimer », « sauter », « sans féculents », « compenser », et tout chiffre présenté comme un manque ou un excès.
9. **Détresse :** si la détection de crise du coach se déclenche, aucune donnée d'observation n'est envoyée au coach (même règle que les victoires).
10. **Accès :** tuile « Observation » sur l'accueil (le bouton « Ça ne va pas ce soir » reste en premier).

## Précisions (réponses à la relecture ; les points marqués « mon choix » sont à vérifier)
- **Repas issus d'une recette** *(mon choix)* : `Meal` gagne un champ facultatif `recipeId` (sauvegarde incluse) ; les repères protéines d'un tel repas viennent du contenu de la recette ; texte libre : mots-clés approximatifs, étiquetés comme tels, repas non reconnus comptés à part.
- **Soirées difficiles** *(mon choix)* : détectées uniquement par un message écrit au coach, pas par l'ouverture de l'écran (l'appli ne suit pas les passages). Le soir : de 18 h à 4 h (même limite de journée).
- **Fenêtre d'observation** *(mon choix)* : début et fin enregistrés (`observationStart`, `observationEnd`) ; arrêter ou finir (jour 14 passé) fixe la fin ; le bilan reste disponible et exportable ensuite ; relancer ouvre une nouvelle période ; seuls les repas et séances de la période comptent.
- **Heure corrigée** *(mon choix)* : `dayKey` est recalculé avec la règle de 4 h ; correction possible jusqu'à 48 h en arrière, jamais dans le futur.
- **Humeur, contexte, heure** *(mon choix)* : proposés quand un repas est noté pendant l'observation, modifiables ensuite depuis le détail du repas ; les repas ajoutés depuis une recette n'ont que l'heure.
- **Filtre de mots** *(mon choix)* : le test couvre les phrases écrites par l'appli ; le texte de la personne (repas, contexte, exercices) est cité tel quel dans une partie distincte, sans analyse.
- **Entraînements** *(mon choix)* : jours et noms d'exercices notés dans l'appli, sans répétitions ni charges ; le bilan précise que Liftoff et les autres activités n'y figurent pas, pour qu'un jour vide ne se lise pas comme une absence.

## Contraintes
- Serverless, tout en IndexedDB sur le téléphone ; CSP inchangée.
- Aucun appel réseau nouveau.
- TDD ; tests, build et `check:dist` avant chaque publication sur `main` (déploiement Netlify automatique).

## Approches considérées
- **A. Mode observation qui s'ajoute à l'existant (choisie)** : peu de nouveauté, réutilise les repas et les séances déjà notés, rien d'obligatoire.
- B. Rappels à heures fixes : plus complet, mais sans serveur il faut des automatisations « Raccourcis » et ça devient vite une pression.
- C. Journal guidé du soir : plus riche, mais lourd à tenir, et le soir est le moment difficile.

## Plan à venir (hors de ce document)
Après l'observation, un second document décrit le plan, à bâtir avec la personne à partir du bilan : régularité des repas, protéines à chaque repas (végétarien), féculents autour des séances, plan d'entraînement fondé sur ce qui est réellement fait, et points à voir avec un·e professionnel·le des troubles du comportement alimentaire. Le plan **ajoute de la structure ; il ne supprime pas de repas**.

## Laissé au constructeur
Libellés exacts, mise en page de l'écran « Observation » et du bilan, ordre des champs de saisie, nom et format du fichier d'export, liste de mots-clés protéines, détails de style et de tests.
