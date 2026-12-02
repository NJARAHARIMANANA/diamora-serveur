@echo off
cd /d "%~dp0"
set "NODE_ENV=development"
set "COOKIE_SECURE=1"
node server.js
pause
