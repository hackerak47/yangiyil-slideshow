@echo off
chcp 65001 >nul
title Yangi Yil Slayd-shou
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nonode
if exist cloudflared.exe goto run
echo.
echo  Telegram Mini App uchun cloudflared yuklab olinmoqda - faqat birinchi marta, taxminan 50 MB...
curl.exe -L --fail -o cloudflared.exe https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
if errorlevel 1 goto nocf
goto run

:nocf
del cloudflared.exe >nul 2>nul
echo  cloudflared yuklanmadi. Mini App ishlamaydi, qolgan hammasi ishlaydi.
echo.

:run
node server.js
echo.
echo Server to'xtadi.
pause
exit /b

:nonode
echo.
echo  Node.js topilmadi!
echo  https://nodejs.org saytidan LTS versiyani yuklab o'rnating,
echo  keyin start.bat ni qayta ishga tushiring.
echo.
start "" https://nodejs.org/
pause
