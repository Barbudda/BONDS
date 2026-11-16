@echo off
rem Lance l'archipel (interface BONDS) et l'ouvre dans le navigateur. Fermer cette fenetre arrete le serveur.
cd /d "%~dp0"
title BONDS - archipel
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://127.0.0.1:4317"
call npm run interface
pause
