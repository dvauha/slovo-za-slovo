@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Слово за слово: запуск на телефоне
if not exist "dist\index.html" (
  echo Сборка приложения...
  call npm run build
)
node scripts\share.mjs
pause
