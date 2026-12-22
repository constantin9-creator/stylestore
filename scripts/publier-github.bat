@echo off
rem Envoie tout le projet sur GitHub (Windows).
rem Premiere fois : scripts\publier-github.bat https://github.com/VOTRE-COMPTE/stylestore.git
rem Ensuite       : scripts\publier-github.bat "message de la modification"
cd /d "%~dp0.."
where git >nul 2>nul || (echo Git n'est pas installe : https://git-scm.com/downloads & exit /b 1)
if not exist .git git init -b main
set "ARG=%~1"
set "MSG=Mise a jour StyleStore"
if /i "%ARG:~0,4%"=="http" (
  git remote remove origin >nul 2>nul
  git remote add origin "%ARG%"
  set "MSG=Premiere version StyleStore"
) else if not "%ARG%"=="" set "MSG=%ARG%"
git remote get-url origin >nul 2>nul || (echo Indiquez d'abord l'adresse du depot GitHub. & exit /b 1)
git add -A
git commit -m "%MSG%"
git push -u origin main
echo Termine. Suivez la mise en ligne dans l'onglet Actions de votre depot.
