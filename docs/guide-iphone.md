# Installer « Compagnon du soir » sur iPhone

À faire une seule fois, avec Safari (pas Chrome : sur iPhone, seule l'installation depuis Safari donne une vraie application).

## 1. Ouvrir l'adresse dans Safari
Ouvre l'adresse de l'application (celle donnée après la mise en ligne). Attends que la page s'affiche.

## 2. L'ajouter à l'écran d'accueil
1. Touche le bouton **Partager** (le carré avec une flèche vers le haut, en bas de l'écran).
2. Fais défiler et touche **Sur l'écran d'accueil**.
3. Laisse le nom « Compagnon » et touche **Ajouter**.

L'icône apparaît avec tes autres applications. Ouvre-la **depuis cette icône** à partir de maintenant : elle s'ouvre en plein écran, sans la barre de Safari.

## 3. Obtenir une clé d'accès (pour que le coach réponde)
Le coach utilise l'IA d'Anthropic. Il faut une clé d'API : ce n'est **pas** un abonnement Claude, c'est un compte à part, payé à l'usage (quelques centimes par soirée).
1. Va sur **console.anthropic.com** et crée un compte.
2. **Billing** : ajoute un moyen de paiement et un petit crédit (5 $ suffisent pour commencer). Règle une **limite de dépense mensuelle** basse.
3. **API Keys** → **Create Key** → donne-lui un nom (« Compagnon ») → copie la clé (elle commence par `sk-ant-`). Elle ne s'affiche qu'une fois.

## 4. La saisir dans l'application
1. Ouvre l'app → **Réglages** → colle la clé dans « Clé d'accès » → enregistre.
2. Touche **Tester la connexion** : tu dois voir « Ça fonctionne ».

La clé reste sur ton téléphone. Elle n'est jamais exportée dans les sauvegardes.

## 5. Vérifier que tout est en ordre (5 minutes)
- **Hors ligne :** active le mode avion, ouvre « Ça ne va pas ce soir » → une phrase douce s'affiche, le 3114 est visible. Désactive le mode avion.
- **Conversation :** écris quelques mots → le coach répond.
- **Repas :** note « 2 œufs, du pain, un yaourt » → une fourchette s'affiche, la liste n'affiche pas de chiffres.
- **Sauvegarde :** Réglages → Exporter → un fichier est créé. Fais-le de temps en temps : c'est la seule protection si Safari efface les données.
- **Rappel du soir :** Réglages → guide pas à pas pour créer l'automatisation dans l'app Raccourcis.

## Observation
Sur l'accueil, « Observation » lance deux semaines où tu notes tes repas comme d'habitude (humeur, mot, heure : facultatifs). Le bilan, sur demande, décrit sans juger et s'exporte en fichier texte.

## Un rituel à 18 h (facultatif)
L'iPhone peut te rappeler d'ouvrir l'appli à l'heure où la journée bascule, sans serveur : app **Raccourcis** → onglet **Automatisation** → **Nouvelle** → **Heure de la journée** (par exemple 18:00, tous les jours) → action **Ouvrir l'URL** avec `https://rosesdurden.github.io/tyler-derniere-tentative/#/` (l'accueil, avec « Aujourd'hui »). Choisis **Exécuter immédiatement** si tu veux qu'elle s'ouvre seule, ou **Demander avant** pour garder la main. Tu peux la couper à tout moment.

## Si quelque chose ne va pas
- **« Sur l'écran d'accueil » n'apparaît pas :** tu n'es pas dans Safari, ou tu es en navigation privée.
- **Le coach répond toujours la même phrase douce :** la clé manque, est fausse ou n'a plus de crédit ; une petite ligne l'indique sous le message. Vérifie dans Réglages → Tester la connexion.
- **Données disparues :** importe ta dernière sauvegarde dans Réglages.
