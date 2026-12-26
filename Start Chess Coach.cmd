@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Chess Coach needs Node.js, from nodejs.org & pause & exit /b)
start "" http://localhost:5177/
node serve.mjs site
echo.
echo Chess Coach stopped. If it says the address is in use, it is already running: just open http://localhost:5177/
pause
