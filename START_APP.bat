@echo off
title InvoiceGuard — AI Invoice Risk Scanner
color 0A
echo.
echo  ==========================================
echo   InvoiceGuard - AI-Powered Invoice Risk Scanner
echo   TetraTHON 2026 Track C: FinTech PS-1
echo  ==========================================
echo.
echo  Starting Backend API (port 5000)...
start "InvoiceGuard API" cmd /k "cd /d %~dp0server && powershell -ExecutionPolicy Bypass -Command npm run dev"

echo  Waiting for backend to initialize...
timeout /t 4 /nobreak > nul

echo  Starting Frontend (port 5173)...
start "InvoiceGuard UI" cmd /k "cd /d %~dp0client && powershell -ExecutionPolicy Bypass -Command npm run dev"

echo  Waiting for frontend to start...
timeout /t 5 /nobreak > nul

echo  Opening browser...
start "" "http://localhost:5173"

echo.
echo  ==========================================
echo   App is running!
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:5000
echo   API Docs: http://localhost:5000/
echo  ==========================================
echo.
echo  Press any key to close this window...
pause > nul
