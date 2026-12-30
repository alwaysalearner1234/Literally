@echo off
cd /d "%~dp0"
if not exist dist\index.html (
  echo Run npm ci and npm run build first.
  pause
  exit /b 1
)
echo Open the local URL shown below in Chrome. Press Ctrl+C to stop the server.
node server.mjs
if errorlevel 1 pause
