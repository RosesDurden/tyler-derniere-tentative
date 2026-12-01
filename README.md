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

1. **Lot 1 — Le soir** (ce dépôt) : socle PWA, clé d'accès, voix du coach, bouton d'aide, conversation, mémoire et retours, repas, semaine, guide du rappel.
2. Lot 2 — Musculation. 3. Lot 3 — Confiance et bilan. 4. Lot 4 — Photos (peut-être jamais).

## Confidentialité

- Données uniquement dans IndexedDB ; export / import manuel dans Réglages (la clé n'est jamais exportée).
- La clé d'accès est saisie par la personne et reste sur l'appareil.
- Requêtes réseau : uniquement `https://api.anthropic.com` (conversation, résumé de mémoire, texte de chaque repas).

## Liste de contrôle iPhone (à faire par la personne, après mise en ligne)

1. Safari → l'adresse → Partager → « Sur l'écran d'accueil » : l'icône ouvre l'app en plein écran, sans le bandeau « Tu es dans Safari ».
2. Réglages : saisir sa clé → « Tester la connexion » → « Ça fonctionne ». Stockage protégé ou non.
3. Mode avion → « Ça ne va pas ce soir » → phrase d'accueil, « Reste avec moi » → message de repli doux, 3114 visible, aucun écran vide.
4. Réseau rétabli → vraie conversation en français, sans verdict ; boutons de retour ; après avoir quitté l'écran, un résumé court dans « Ce dont le coach se souvient ».
5. Repas : « 2 œufs, du pain, un yaourt » → fourchette plausible ; la liste sans chiffres ; la semaine montre une moyenne, pas de total du jour.
6. Rappel : créer l'automatisation d'après le guide ; noter ce qu'ouvre un toucher sur la notification.
7. Export → fichier sans clé ; supprimer un repas ; importer → le repas revient, la clé locale est conservée.
8. Voix : pour chacune des trois voix, cinq échanges dont un où la personne parle de son corps : ton conforme, aucun mot sur le physique des acteurs, aucune comparaison, aucun verdict ; « Plus doucement » change le ton.

## Vérifié sur iPhone

_Pas encore fait._
