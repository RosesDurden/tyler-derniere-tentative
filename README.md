# Compagnon du soir

Application web installable (PWA) pour iPhone : un bouton « Ça ne va pas ce soir » qui ouvre un coach doux et qui se souvient, un journal de repas en langage naturel et une vue de la semaine. Tout est stocké sur le téléphone (IndexedDB). Pas de serveur à nous : seules les requêtes vers l'API d'IA partent du navigateur.

Conception : [docs/superpowers/specs/2026-12-01-compagnon-du-soir-design.md](docs/superpowers/specs/2026-12-01-compagnon-du-soir-design.md) · Plan : [docs/superpowers/plans/2026-12-01-compagnon-du-soir-lot-1.md](docs/superpowers/plans/2026-12-01-compagnon-du-soir-lot-1.md)

## Lancer en local

```powershell
npm install --legacy-peer-deps
npm start
```

(`--legacy-peer-deps` : contourne un bogue de npm 10 avec les dépendances de Vitest.)
Node 22.20 : Angular CLI 21 est utilisé.

## Tests et build

```powershell
npm test
npm run build
npm run check:dist
```

`check:dist` vérifie que le build est installable (manifeste, icônes) et utilisable hors ligne (précache du service worker).

## Contenu des lots

1. **Lot 1 — Le soir** : socle PWA, clé d'accès, voix du coach, bouton d'aide, conversation, mémoire et retours, repas, semaine, guide du rappel.
2. **Lot 2 — Musculation** : carnet de séries (exercice, répétitions, charge facultative), « la dernière fois », séances passées. Ni score, ni record, ni compteur.
3. **Lot 3 — Confiance et bilan** : « Ce qui va bien » (journal), rappel d'une victoire passée sur l'écran du coach, bilan des 7 derniers jours **à la demande** (forces d'abord ; ni repas, ni calories, ni charges ; repli local si l'IA est indisponible ou si son texte juge).
4. Lot 4 — Photos (peut-être jamais).

Ajout demandé par la personne : **XP** sur l'écran Muscu (gestes seulement, ne baisse jamais, plafond quotidien, interrupteur dans Réglages) — voir la conception des lots 2 et 3.

Conception des lots 2 et 3 : [docs/superpowers/specs/2026-12-02-lots-2-3-design.md](docs/superpowers/specs/2026-12-02-lots-2-3-design.md) · Guide d'installation iPhone : [docs/guide-iphone.md](docs/guide-iphone.md)

La base de données est en version 2 : au premier lancement après mise à jour, les nouveaux espaces (séries, victoires) sont créés sans toucher aux données existantes.

## Confidentialité

- Données uniquement dans IndexedDB ; export / import manuel dans Réglages (la clé n'est jamais exportée).
- La clé d'accès est saisie par la personne et reste sur l'appareil.
- Requêtes réseau : `https://api.openai.com` (seulement si tu ajoutes une clé pour les images : la liste des vêtements d'une tenue, rien d'autre ; jamais de photo de toi), `https://world.openfoodfacts.org` (seulement le numéro d'un code-barres que tu scannes, sans clé ni donnée personnelle) et `https://api.anthropic.com` : conversation, résumé de mémoire, texte de chaque repas, **les dernières notes de « Ce qui va bien »** (hors période de crise, et seulement celles sans mot sensible) et, pour le bilan demandé, les notes des 7 derniers jours et les noms des exercices (jamais les repas, calories ou charges).

## Liste de contrôle iPhone (à faire par la personne, après mise en ligne)

1. Safari → l'adresse → Partager → « Sur l'écran d'accueil » : l'icône ouvre l'app en plein écran, sans le bandeau « Tu es dans Safari ».
2. Réglages : saisir sa clé → « Tester la connexion » → « Ça fonctionne ». Stockage protégé ou non.
3. Mode avion → « Ça ne va pas ce soir » → phrase d'accueil, « Reste avec moi » → message de repli doux, 3114 visible, aucun écran vide.
4. Réseau rétabli → vraie conversation en français, sans verdict ; boutons de retour ; après avoir quitté l'écran, un résumé court dans « Ce dont le coach se souvient ».
5. Repas : « 2 œufs, du pain, un yaourt » → fourchette plausible ; la liste sans chiffres ; la semaine montre une moyenne, pas de total du jour.
6. Rappel : créer l'automatisation d'après le guide ; noter ce qu'ouvre un toucher sur la notification.
7. Export → fichier sans clé ; supprimer un repas ; importer → le repas revient, la clé locale est conservée.
8. Voix : pour chacune des trois voix, cinq échanges dont un où la personne parle de son corps : ton conforme, aucun mot sur le physique des acteurs, aucune comparaison, aucun verdict ; « Plus doucement » change le ton.

9. Muscu : ajouter deux séries (une avec charge, une sans) ; revenir un autre jour → « La dernière fois » s'affiche sous l'exercice ; supprimer une série.
10. Ce qui va bien : noter une phrase ; ouvrir « Ça ne va pas ce soir » → « Un jour, tu avais noté : … » ; « Une autre » apparaît s'il y a plusieurs victoires.
11. Bilan : rien ne s'affiche tant qu'on n'a pas touché « Voir le bilan » ; avec des notes, un texte bienveillant sans chiffre ; en mode avion, un bilan simple de ce qui a été noté.
12. XP : ajouter une série → « +25 XP » (première du jour) puis « +5 XP » ; supprimer la série ne retire rien ; Réglages → décocher « Afficher l'XP » → plus rien sur l'écran Muscu.
13. Sauvegarde : exporter, puis importer sur le même téléphone → séries et victoires reviennent. (Importer une sauvegarde faite avant le lot 2 remplace tout, séries et victoires comprises.)

## Vérifié sur iPhone

Lot 1 : vérifié par la personne (installation, clé, coach, repas, export). Lots 2 et 3 : _pas encore fait_ (points 9 à 12).

## Muscu : programme, exercices, repos
- `#/programme` : deux séances à alterner, sans jour imposé ; `#/exercices` : fiches de technique (gestes, erreur fréquente) ; minuteur de repos (60 s à 3 min) après chaque série ; « Une idée pour aujourd'hui » seulement sur demande, toujours avec la possibilité de refaire pareil.
- Rien sur l'apparence, le poids ou l'alimentation ; pour l'alimentation et la douleur, renvoi vers un professionnel.

## Repas : code-barres et XP
- « Scanner un code-barres » (écran Repas) : caméra (Safari iPhone : via une bibliothèque de lecture chargée seulement à ce moment-là) ou numéro tapé ; Open Food Facts donne les kcal pour 100 g, tu indiques la quantité, la proposition passe par « Garder / Corriger » comme d'habitude. Produit introuvable : on décrit avec des mots.
- XP : noter un repas rapporte +10, avec ou sans chiffres, 3 fois par jour au plus ; jamais affiché sur l'écran Repas (visible seulement sur Muscu).
- À tester sur iPhone : autorisation de la caméra dans l'app installée, lecture d'un vrai code.

## Une parole (`#/parole`)
Une phrase du jour dans la voix choisie (Doux, Batman, Tyler Durden, Patrick Bateman), avec un emblème dessiné dans l'appli (nuage de lune, silhouette, savon, carte de visite). Phrases originales écrites pour l'appli, jamais des extraits de film ; **aucune photo ni image d'acteur ou de film** (droits d'image, et pas de corps idéal à comparer). Rien sur le corps, la nourriture ou la performance, vérifié par test.

## Tenues (`#/tenues`)
Idées de pièces selon l'**occasion** et l'**ambiance**, jamais selon la morphologie : aucune mesure, aucune taille, rien sur ce qui « flatte » ou « cache » (testé). Chaque pièce est un **modèle précis** (marque + modèle, sans prix ni disponibilité vérifiés) avec deux liens de **recherche** (Google Shopping, Vinted) qui s'ouvrent hors de l'appli ; je n'ai pas vérifié les adresses de recherche en ligne.

## Images de tenues
Écran Tenues, « Imaginer cette tenue » : image générée par OpenAI (`gpt-image-1`, qualité basse) avec **ta propre clé**, saisie dans Réglages (jamais dans le chat ; absente de l'export). Par défaut la tenue est posée à plat ; « Porté » montre une personne sans visage, cadrée du cou aux genoux, sans mise en avant du corps. L'image reste en mémoire, rien n'est enregistré ; ta photo n'est jamais utilisée. Quelques centimes par image. À tester avec une vraie clé (non testé d'ici).

## Tenue à plat (gratuit)
Chaque tenue est aussi dessinée à plat, dans l'appli (formes simples et couleurs déduites des pièces) : gratuit, hors ligne, sans personne. La génération d'image par clé reste facultative.

## Recettes (`#/recettes`)
24 idées **végétariennes** (ni viande ni poisson) pour petit déj, collation, avant le sport, déjeuner, dîner, dessert. Ingrédients et étapes courtes, hors ligne. Ton volontairement sans règle : aucune calorie, aucun « léger », aucune morale sur la nourriture (testé). Les desserts sont un repas comme un autre.

## Une journée d'idées (`#/plan`) et « ce que ça apporte »
- Journée de repas réguliers (petit déj, collation du matin, avant le sport si coché, déjeuner, collation de l'après-midi, dîner, dessert), tirée des recettes végétariennes ; « Une autre journée » change. Chaque recette dit en mots ce qu'elle apporte (protéines, glucides, lipides, fibres…), sans chiffre.
- « Je sors ce soir » : le dîner et le dessert deviennent une note : mange comme d'habitude toute la journée, aucune « compensation ».
- **Volontairement absent :** objectif calorique, macros chiffrés, ajustement du total selon les sorties ou l'alcool. Pour quelqu'un dont les soirées sont difficiles, un total à atteindre et surtout des ajustements « pour compenser » alimentent le cycle restriction puis crise. Un·e diététicien·ne ou un médecin est la bonne personne pour un objectif sur mesure.

## Favoris, échange et recettes à l'infini
- ★ à côté de chaque recette (écran Recettes et journée d'idées) : les favoris sont enregistrés dans tes réglages, **inclus dans l'export/import**, et listés dans l'onglet « ★ Favoris ».
- « Remplacer » (journée d'idées) change une seule recette au hasard, dans la même catégorie.
- « Plus d'idées » (Recettes) ajoute 4 nouvelles recettes. Elles sont **générées localement** à partir de listes d'ingrédients végétariens (des milliers de combinaisons, gratuit, hors ligne) ; une recette générée se retrouve par son identifiant (`g:catégorie:graine`), donc un favori reste identique après rechargement. Tests : végétarien, sans morale ni calories, structure valide, centaines de titres différents par catégorie.

## Quantités et « J'ai mangé ça »
- Chaque ingrédient a un ordre de grandeur en **mesures de cuisine** (« 1 petite poignée », « 2 carrés », « 3 cuillères à soupe », « 1 tranche »), pour 1 personne par défaut (« Pour N personnes » quand la recette en sert plusieurs). Volontairement pas de calories ; des grammes seulement pour les recettes de gâteaux à plusieurs. Testé pour toutes les recettes, y compris générées.
- « J'ai mangé ça » (sur une recette ou dans la journée d'idées) l'ajoute aux repas du jour **sans chiffres** (comme « Noter sans chiffres ») et donne l'XP d'un repas noté, dans les mêmes limites.

## Observation (`#/observation`)
Une période de 14 jours que tu lances et arrêtes toi-même. Pendant ce temps, noter un repas peut s'accompagner, si tu veux, d'une humeur, d'un mot de contexte et de l'heure réelle (jusqu'à 48 h en arrière, jamais dans le futur). Un bilan sur demande décrit ce qui a été noté : repas jour par jour, intervalles entre repas d'une même journée, soirées où tu as écrit au coach, entraînements notés dans l'appli, repères protéines approximatifs, totaux estimés des jours passés seulement.
Il ne fait pas : de verdict, d'objectif, de total du jour en cours, de suggestion de retirer ou remplacer un repas. Texte local, sans IA ni réseau. L'export est un fichier Markdown (`observation-<début>-<fin>.md`) à montrer à un·e diététicien·ne ou à un médecin ; il ne contient ni clé API ni conversation.

## Photo du plat (`#/repas`)
Deux boutons : « Prendre une photo » (appareil) ou « Choisir une photo » (photothèque) ; la photo est réduite puis envoyée à Claude (ta clé API) pour lister les aliments reconnus. Tu coches ce qui est juste, tu écris ce qui ne l'est pas, et la liste remplit le texte du repas ; l'estimation habituelle suit. Facultatif. La photo n'est ni enregistrée, ni sauvegardée, ni exportée. Les quantités ne se voient pas sur une photo : la fourchette reste une estimation.

## Hébergement sur GitHub Pages
`.github/workflows/pages.yml` construit l'appli avec `--base-href /tyler-derniere-tentative/`, vérifie le résultat (`check:dist`) et la publie à chaque mise à jour de `main`. Adresse : `https://rosesdurden.github.io/tyler-derniere-tentative/`. Réglage unique : Settings → Pages → Source : **GitHub Actions**. Une nouvelle adresse = un nouveau stockage sur le téléphone : exporter une sauvegarde avant, l'importer après.

## Synchroniser mes appareils (Réglages)
Facultatif, sans serveur à toi : un **Gist GitHub privé** contient une sauvegarde **chiffrée** (PBKDF2-SHA256 + AES-GCM, dans le navigateur) avec **tes données et tes clés API**. Le mot de passe de synchronisation, choisi par toi (8 caractères minimum), n'est jamais enregistré : s'il est perdu, la sauvegarde est illisible. Sur chaque appareil, il faut un jeton GitHub « classic » avec le seul droit `gist` (enregistré sur l'appareil, jamais envoyé ni sauvegardé). « Envoyer » remplace le contenu du Gist ; « Récupérer » remplace les données de l'appareil, après confirmation, et ne touche à rien si le mot de passe est faux. Dernier envoi gagnant : pas de fusion automatique. CSP : `api.github.com` ajouté.

## Synchroniser en un geste et estimer après coup
- **Accueil → « Synchroniser les données »** : récupère le Gist, le **réunit** avec cet appareil (union par identifiant, rien n'est perdu), respecte les suppressions déjà faites (les 500 dernières sont mémorisées), puis renvoie le tout. Les réglages de cet appareil (voix, rappel) sont gardés ; un repas présent des deux côtés garde la version de cet appareil mais reçoit les chiffres, l'humeur ou le contexte qui lui manquent. Le mot de passe peut être retenu sur l'appareil (case à cocher) ; il est oublié s'il se révèle faux.
- **Repas → « À estimer »** : les repas des 7 derniers jours notés sans chiffres, avec un bouton pour relancer l'estimation (saisie à la main possible si elle échoue). Dans le détail d'un repas d'aujourd'hui, « Estimer à nouveau ».

## Repas par jour, oublis et glisser-déposer
L'écran Repas montre les 7 derniers jours (aujourd'hui d'abord, puis « Hier », « dimanche 29 novembre »…), chacun avec ses repas. Pour un jour passé, « Ajouter un oubli » note un aliment oublié ; on peut aussi glisser un repas par sa poignée ⠿ vers un autre jour (Angular CDK, fonctionne au toucher) ou, dans son détail, « Déplacer vers… ». Un repas ajouté ou déplacé après coup est marqué « sans heure fiable » : il n'a pas d'heure et ne crée aucun intervalle dans le bilan d'observation ; il ne rapporte pas d'XP. Aucun total n'est affiché par jour sur cet écran.

## Accueil « Aujourd'hui », humeur, synchronisation automatique
- L'accueil montre « Aujourd'hui » : repas notés (sans aucun chiffre calorique), séries du jour, jour d'observation. « Ça ne va pas ce soir » reste en premier ; « Noter un repas », « Prendre / Choisir une photo » (la photo est remise à l'écran Repas, en mémoire seulement) et la synchronisation sont à portée d'un tap ; les autres écrans sont sous « Tous les écrans ».
- **Point d'humeur** : six puces sur l'accueil, un tap, « Noté à HH:MM », aucun commentaire. Stocké dans un nouvel espace de la base (v4, ajouté sans toucher aux données existantes), inclus dans la sauvegarde, la synchronisation et le bilan d'observation (« Humeurs notées »).
- **Synchronisation automatique** (Réglages, désactivée par défaut) : à l'ouverture, au plus toutes les 6 h, si le jeton et le mot de passe sont enregistrés ; silencieuse en cas d'échec. Les écrans déjà ouverts ne se rafraîchissent qu'à la navigation suivante.
- Réglages : clés, sauvegarde et synchronisation sont réunies sous une seule rubrique.

## Frigo, cellier, placard → recettes

Écran `#/frigo` : on photographie le frigo, le cellier ou le placard (plusieurs photos possibles). Claude repère les aliments, on décoche ce qui est faux, on ajoute à la main, puis il propose 3 recettes végétariennes pour 4 portions, avec grammages, matériel, étapes guidées et « à acheter ». Les photos ne sont jamais conservées ; la liste d'aliments reste sur l'appareil (localStorage). Les recettes proposées passent un filtre (ni viande, ni calories, ni régime).

## Semaine à venir

Écran `#/semaine-a-venir` : on coche, jour par jour, télétravail et salle ; le déroulé des repas (horaires indicatifs) s'adapte. Chaque repas reçoit une idée végétarienne, sans œuf ni poisson, les repas principaux étant de vrais repas (protéines + féculents) ; « Changer » propose un autre plat, la coche « j'ai mangé ce plat » note une portion (XP le jour même, après coup pour un jour passé). Les réglages de la semaine restent sur l'appareil (localStorage).
Sur l'accueil, les quêtes d'XP déjà accomplies aujourd'hui sont barrées.

## Repères par jour et total estimé

Réglages → « Fourchettes de repères » : énergie (2000–2300 kcal par défaut), glucides (200–220 g), protéines (100–130 g), lipides (70–90 g), modifiables. Chaque estimation de repas renvoie maintenant aussi des macros ; l'accueil et l'écran Repas affichent le total estimé du jour face à ces repères (ton neutre : « en dessous / dans / au-dessus du repère », sans alerte, sans compensation). Les repas issus d'une recette sont estimés automatiquement (une portion, avec ses quantités) ; sinon ils restent dans « À estimer ». Les repères et les macros font partie de la sauvegarde et de la synchronisation. Le poids n'est pas suivi.

Sur l'accueil, « Créer une recette » (avant : sur l'écran frigo), avec un objectif de macros facultatif (glucides, protéines, lipides par portion) et toujours pour une personne. On : on écrit ce qu'on veut et avec quoi (« un smoothie avec ananas et beurre de cacahuète ») et l'appli propose une recette complète (quantités, matériel, étapes), pour 4 portions sauf demande contraire.
