@echo off
cd /d "%~dp0"
echo.
echo  Starting Cosmic Portfolio...
echo  (Local server required to load 3D planet models)
echo.
where npm >nul 2>&1
if %errorlevel%==0 (
  npm run dev
  goto :eof
)
where python >nul 2>&1
if %errorlevel%==0 (
  echo Using Python server at http://localhost:8080/OPEN-ME.html
  start "" "http://localhost:8080/OPEN-ME.html"
  python -m http.server 8080
  goto :eof
)
echo Install Node.js or Python to run a local server.
echo Then open OPEN-ME.html through that server (not as a file).
pause
