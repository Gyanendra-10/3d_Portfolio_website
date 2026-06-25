@echo off
cd /d "%~dp0"
echo.
echo  Opening Cosmic Portfolio in your browser...
echo  (No Node.js required - uses OPEN-ME.html)
echo.
start "" "%~dp0OPEN-ME.html"
timeout /t 3 >nul
