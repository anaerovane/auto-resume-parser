@echo off
title Start All Services

echo ================================================================
echo          Resume Parser System - Start All
echo ================================================================
echo.
echo Starting services...
echo.

cd /d "%~dp0"

echo [1/2] Starting Backend Server (Port 3000)...
start "Backend-Port3000" cmd /k "cd /d \"%~dp0\" && echo Starting backend... && node server.js"
timeout /t 3 /nobreak >nul

echo [2/2] Starting Frontend Server (Port 5176)...
start "Frontend-Port5176" cmd /k "cd /d \"%~dp0\modern-ui\" && echo Starting frontend... && npm run dev"

echo.
echo ================================================================
echo Services starting...
echo.
echo Backend: http://localhost:3000
echo Frontend: http://localhost:5176
echo.
echo Visit: http://localhost:5176
echo.
echo TIP: 
echo   - Backend logs window: "Backend-Port3000"
echo   - Frontend logs window: "Frontend-Port5176"
echo ================================================================
echo.
timeout /t 5 /nobreak >nul

start http://localhost:5176

echo.
echo Browser opened!
echo Press any key to exit this window (servers will keep running)
pause >nul
