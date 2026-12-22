# Publier StyleStore : site, application installable et APK

## 1. Une seule fois : préparer GitHub
1. Créez un compte sur https://github.com, puis un dépôt vide (bouton **New**), nom : `stylestore`. Laissez-le sans README.
2. Copiez l'adresse du dépôt, par exemple `https://github.com/votre-compte/stylestore.git`.
3. Installez Git (https://git-scm.com/downloads) et Node 20 (https://nodejs.org).
4. Dans le dépôt GitHub : **Settings > Pages > Source : GitHub Actions**.

## 2. Envoyer le projet (script automatique)
Dans le dossier du projet :

- Mac / Linux, première fois : `bash scripts/publier-github.sh https://github.com/votre-compte/stylestore.git`
- Windows, première fois : `scripts\publier-github.bat https://github.com/votre-compte/stylestore.git`
- Ensuite, après chaque modification : même commande avec un message, par exemple `bash scripts/publier-github.sh "ajout des prix"`.

GitHub demande votre connexion la première fois (utilisez un « Personal access token » comme mot de passe si on vous le demande : Settings > Developer settings > Tokens, droit `repo` et `workflow`).

## 3. Le site se met en ligne tout seul
À chaque envoi, l'onglet **Actions** lance « Site en ligne ». Au bout d'une à deux minutes, l'adresse est
`https://votre-compte.github.io/stylestore/`.

## 4. Installer l'application sur un téléphone
- **Android (Chrome)** : ouvrez l'adresse, menu ⋮ > **Installer l'application**.
- **iPhone (Safari)** : bouton Partager > **Sur l'écran d'accueil**.

## 5. Fabriquer le fichier APK Android
Onglet **Actions > APK Android > Run workflow**. Quand c'est vert, ouvrez l'exécution et téléchargez **stylestore-apk**. Décompressez, envoyez `app-debug.apk` sur un téléphone Android et installez-le (autorisez les sources inconnues).
Cet APK sert aux essais. Pour Google Play, il faudra un APK signé et un compte développeur (environ 25 $, une fois).

## Important
Cette version est une maquette : comptes et données restent dans le navigateur. Avant de vendre pour de vrai, il faut brancher Supabase.
