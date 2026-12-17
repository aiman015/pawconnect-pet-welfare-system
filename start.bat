@echo off
cd /d "%~dp0"
start "" cmd /c "timeout /t 12 >nul & start http://localhost:5173"
node scripts\dev.mjs
pause
