# Compagnon du soir — document de conception

Date : 2026-12-01 · Statut : à approuver · Langue de l'app : français

## 1. Intention et pourquoi

Application personnelle, pour une seule personne, sur iPhone.

Contexte donné par la personne : six ans de prise de poids après des années de yoyo. Ses journées d'alimentation sont « parfaites », mais le soir après le dîner elle fait de grosses crises de boulimie. Ce qui les déclenche : de la tristesse, un mal-être dans son corps, un état dépressif. Elle dit qu'elle ne croit plus que quelque chose puisse l'aider.

Ce qu'elle a demandé au départ : enregistrer ses calories, suivre sa musculation, être encouragée quand elle est au plus bas, gagner en confiance, être conseillée sur ce qu'elle fait de bien et de mal, analyser son corps par photo, et que l'application apprenne de ses erreurs.

**Lecture retenue :** le cœur du projet n'est pas le compteur de calories, c'est le soir. La chaîne est « tristesse → crise », la nourriture est à la fin. L'application est d'abord un compagnon présent à ce moment-là, ensuite un carnet de suivi.

## 2. Objectifs

- Être présente et douce au moment où ça ne va pas, avec un effort minimal demandé (un bouton, trois mots, ou rien).
- Un coach qui converse, se souvient de la personne et s'ajuste à ce qui l'aide ou l'énerve.
- Un journal de repas à très faible effort, sans score quotidien.
- Un suivi de musculation simple.
- Des données qui restent sur le téléphone.

## 3. Non-objectifs

- Ce n'est ni un outil médical ni un thérapeute, et l'app ne se présente jamais comme tel.
- Aucun objectif de perte de poids, aucun objectif calorique, aucun « déficit » imposé par l'app.
- Pas de comptes, pas de multi-utilisateur, pas de publication sur l'App Store.
- Pas d'analyse de photos du corps dans les premiers lots (voir §8).
- Les licences et droits d'auteur sont hors sujet (usage strictement personnel).

## 4. Anti-objectifs (l'échec même si tout fonctionne techniquement)

- Un message qui juge, culpabilise ou note : « journée ratée », « tu as craqué », « tu n'as pas tenu ».
- Un score, une série (« streak ») ou un objectif qu'on « casse ». Les chiffres ne doivent jamais devenir une arme contre elle.
- Une application qui demande de l'effort ou une bonne volonté les soirs où la personne est au plus bas.
- Des conseils de restriction alimentaire.
- Laisser croire que l'app remplace un soutien humain ou médical.
- Des jugements sur le corps, y compris « positifs » comparatifs.
- Une voix du coach qui évoque le physique des acteurs, ou qui compare la personne à un personnage ou à un corps idéal.

## 5. Contraintes

- **Plateforme :** iPhone, application web installée sur l'écran d'accueil depuis Safari (PWA). Pas de Mac ni de compte développeur Apple requis.
- **Stockage :** tout sur l'appareil (IndexedDB). Safari peut purger des données : demander le stockage persistant et fournir un export / une sauvegarde manuelle facile.
- **Coach IA :** appelé directement depuis le navigateur vers un service d'IA en ligne. Seuls en partent : les messages de conversation, le résumé de mémoire, et le texte de chaque repas que la personne écrit (lots 2-3 : aussi les dernières notes « ce qui va bien » et, pour le bilan à la demande, les notes de la semaine et les noms d'exercices) pour que l'IA estime les calories (correction faite au moment du plan : cette dernière mention manquait, alors que §7 prévoit déjà l'estimation par l'IA). La clé d'accès est saisie une fois par la personne et stockée sur l'appareil. Elle doit créer un compte chez le fournisseur du service, et l'usage a un petit coût.
- **Pas de serveur à nous.** Conséquence sur iOS : une page web ne peut pas programmer de notification locale. Le rappel du soir passe donc par une automatisation de l'app Raccourcis d'iOS (tous les jours à l'heure choisie : notification qui ouvre l'app). Mon choix, voir §7. **À vérifier tôt dans le lot 1 :** sur iOS, une application installée à l'écran d'accueil et Safari ont des stockages séparés. Si le rappel ouvre Safari au lieu de l'app installée, la personne y verrait une app vide. Dans ce cas, le rappel se limite à une notification de texte, et c'est elle qui touche l'icône.
- **Hébergement :** l'app doit être servie en HTTPS pour s'installer. Seuls les fichiers de l'app sont hébergés, jamais les données. Le dépôt GitHub reste **privé**, parce que les instructions du coach contiendront des éléments très personnels (voir §7). L'hébergement se fait donc sur un service gratuit qui accepte un dépôt privé (Cloudflare Pages ou Netlify). Mon choix.
- **Langue et pays :** interface et coach en français ; on suppose la France (d'où le 3114). À adapter si ce n'est pas le cas.
- **Hors ligne ou erreur du service d'IA :** le bouton « ça ne va pas ce soir » ne doit jamais ouvrir un écran vide. En cas de coupure, il affiche un message de repli écrit à l'avance (doux, sans effort demandé) et l'accès aux ressources d'aide.
- **Sécurité des personnes :** si la personne évoque l'envie de se faire du mal, le coach l'oriente sans discours vers le 3114 (France, gratuit, 24 h/24) et vers une personne de confiance. L'app doit avoir un accès permanent et discret à ces ressources.

## 6. Approches envisagées

| | Approche | Avantage | Inconvénient |
|---|---|---|---|
| A | App web locale, coach « écrit à l'avance » | 100 % privé, gratuit, simple | Le coach ne converse pas, n'analyse pas de photos |
| **B (choisie)** | **Même base locale + coach IA en ligne** | **Vraie conversation, mémoire, s'adapte** | **Les conversations quittent le téléphone, internet et petit coût** |
| C | App native avec IA sur le téléphone | Privée et « intelligente » | Bien plus lourde, qualité limitée |

La personne a choisi B en connaissance du compromis de confidentialité. Je recommandais de poser d'abord la base de A, ce qui reste vrai : B s'appuie sur A.

## 7. Décisions

**Décidées avec la personne**
- Coach IA en ligne accepté (B). Les conversations quittent le téléphone.
- iPhone.
- Le premier lot commence par le soir, pas par le suivi complet.
- Pas de score quotidien affiché sur les repas ; vue sur la semaine plutôt que verdict journalier.

**Mes choix (à corriger)**
- Modèles : le coach converse avec `claude-sonnet-5-5` ; l'estimation des calories utilise `claude-haiku-5-5` (rapide et peu coûteux).
- « Apprendre de ses erreurs » = mémoire, pas entraînement. À chaque conversation, le coach reçoit un résumé compact (soirs difficiles, ce qui a aidé, ce qui a énervé) et les retours de la personne (« ça m'a aidé » / « ça m'a énervé »). Un résumé est mis à jour régulièrement.
- Calories : la personne écrit en langage naturel (« 2 œufs, du pain, un yaourt »), l'IA propose une estimation avec fourchette, la personne peut corriger. Les calories sont enregistrées, mais le total du jour n'est pas affiché par défaut : l'écran montre la semaine (moyenne et fourchette), et le détail d'un jour est à un toucher, jamais en avant. Aucun chiffre ne forme un score.
- Rappel du soir : automatisation Raccourcis iOS (la personne la crée une fois, guidée pas à pas par l'app). Pas de serveur de notifications.
- Garde-fous du coach, inscrits dans ses instructions : jamais de verdict ; jamais de conseil de restriction ni de commentaire sur le poids ou le corps ; ne se présente pas comme thérapeute ; rappelle rarement et sans insister l'existence d'un soutien humain ; escalade vers le 3114 en cas d'idées de se faire du mal.

**Voix du coach (ajout du 2026-12-01, demandé par la personne ; à approuver)**
- La personne veut que le coach lui parle comme trois personnages : Tyler Durden (Fight Club), Batman joué par Christian Bale, et Patrick Bateman joué par Christian Bale (American Psycho). Elle précise que ce sont des films dont les acteurs ont un corps qu'elle rêverait d'avoir.
- **Une voix change le style, jamais le fond.** Les garde-fous ci-dessus passent avant toute voix. Chaque voix est décrite par son ton (rythme, humour, thèmes), pas par des citations : aucun long extrait de dialogue.
- **Rien sur le physique.** Aucune voix ne parle du corps ou du physique des acteurs, ni ne compare la personne à un personnage ou à un corps idéal. Le mal-être corporel est le déclencheur connu des crises : les corps admirés ne doivent pas devenir un étalon.
- **Ce qu'on garde de chaque voix.** Batman : mentor stoïque, voix grave, phrases courtes, tomber pour mieux se relever. Tyler Durden : direct, ironique, se moque du bruit du monde (apparences, performance) et jamais de la personne ; ni douleur, ni punition, ni autodestruction, ni violence. Patrick Bateman : ton sec, soigné, pince-sans-rire, goût des rituels et des listes ; rien de sa cruauté, de son mépris, de sa violence ni de sa vanité sur l'apparence.
- **Choix et sortie de secours (mes choix).** La voix se choisit dans les réglages (Doux, Batman, Tyler Durden, Patrick Bateman), Batman par défaut. Dans la conversation, un bouton « Plus doucement » repasse en voix douce pour le reste de la séance, d'un seul toucher. Les messages de repli (hors ligne) restent en voix douce.
- Les textes exacts des voix sont à relire avec la personne avant usage.

## 8. Ordre de construction

1. **Lot 1 — Le soir.** Socle PWA (installation, stockage persistant, export), saisie de la clé d'accès, choix de la voix du coach, bouton « ça ne va pas ce soir », conversation avec le coach, mémoire et retours, journal de repas en langage naturel, vue de la semaine, guide de création du rappel Raccourcis.
2. **Lot 2 — Musculation.** Séances, exercices, séries, poids ; consultation simple.
3. **Lot 3 — Confiance et bilan.** Journal de ce qui a bien été, rappel des victoires, bilan hebdomadaire bienveillant (les forces d'abord ; pas de liste de « mauvais »).
4. **Lot 4 — Photos du corps (peut-être jamais).** Décision séparée, plus tard. Si elle se fait : suivi d'évolution sans jugement, seulement à la demande, avec garde-fous. Mal-être corporel = déclencheur connu des crises.

## 9. Laissé au constructeur

Pile technique (légère de préférence), structure des données, mise en page et identité visuelle (calme, peu de chiffres à l'écran), organisation du code, tests, formulation exacte des messages du coach (à relire avec la personne avant usage).

## 10. Questions ouvertes

- **Hébergement :** réglé par défaut dans §5 (dépôt privé, Cloudflare Pages ou Netlify). Rien n'est mis en ligne sans accord explicite de la personne.
- **Soutien professionnel :** la personne n'a pas dit si elle est déjà suivie. Si oui, l'app peut s'y adosser (par exemple un résumé à montrer). À reposer plus tard, sans pression.
- **Heure du rappel du soir :** à choisir par la personne.
