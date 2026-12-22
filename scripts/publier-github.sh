#!/usr/bin/env bash
# Envoie tout le projet sur GitHub. Usage :
#   première fois : bash scripts/publier-github.sh https://github.com/VOTRE-COMPTE/stylestore.git
#   ensuite       : bash scripts/publier-github.sh "message de la modification"
set -euo pipefail
cd "$(dirname "$0")/.."
command -v git >/dev/null || { echo "Git n'est pas installé : https://git-scm.com/downloads"; exit 1; }
[ -d .git ] || { git init -b main; echo "Dépôt Git créé."; }
if [[ "${1:-}" == *://* || "${1:-}" == git@* || "${1:-}" == *.git ]]; then
  git remote remove origin 2>/dev/null || true
  git remote add origin "$1"; MSG="Première version StyleStore"
else
  MSG="${1:-Mise à jour StyleStore $(date '+%Y-%m-%d %H:%M')}"
fi
git remote get-url origin >/dev/null 2>&1 || { echo "Indiquez d'abord l'adresse du dépôt GitHub (voir l'en-tête du script)."; exit 1; }
git add -A
git diff --cached --quiet && echo "Rien de nouveau à envoyer." || git commit -m "$MSG"
git push -u origin main
echo "Terminé. Suivez la mise en ligne dans l'onglet Actions de votre dépôt."
