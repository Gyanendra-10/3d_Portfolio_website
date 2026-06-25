@echo off
cd /d "%~dp0"
echo.
echo  Starting Cosmic Portfolio...
echo  (Local server required to load 3D planet models)
echo.
where npm >nul 2>&1
if %errorlevel%==0 (
  npm run dev
) else (
  echo Node.js not found. Install Node.js, then run: npm install ^& npm run dev
  pause
)
