@echo off
where node >nul 2>nul || (echo Install Node.js from https://nodejs.org first, then try again. & pause & exit /b 1)
node "%~dp0apply.mjs" remove
pause
