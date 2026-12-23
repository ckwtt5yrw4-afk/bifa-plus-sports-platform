@echo off
title BIFA Plus
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode

if exist node_modules goto deps_ok
echo Installing BIFA Plus (first run only, takes a minute)...
call npm install
if errorlevel 1 goto fail
:deps_ok

if exist data\bifa.db goto run
echo.
echo ===== Create the owner (administrator) account =====
set /p ADMIN_EMAIL=Owner email: 
set /p ADMIN_PASSWORD=Owner password (10+ characters, letters AND digits): 
call npm run create-admin -- %ADMIN_EMAIL% "Platform Owner"
if errorlevel 1 goto fail

:run
echo.
echo Starting BIFA Plus... keep the server window open while you use the app.
start "BIFA Plus server" cmd /k npm start
timeout /t 4 /nobreak >nul
start "" http://localhost:3000
exit /b

:nonode
echo Node.js is not installed. Install the LTS version from https://nodejs.org then run this file again.
pause
exit /b

:fail
echo.
echo Something went wrong - see the message above.
pause
