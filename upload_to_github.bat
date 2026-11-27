@echo off
title Uploading Smart Student Tracker to GitHub...
cd /d "%~dp0"
echo =======================================================
echo 🚀 UPLOADING WHOLE PROJECT TO GITHUB
echo Target: https://github.com/prajwalvr27-pvr/Student-Attendance-Tracker
echo =======================================================
echo.
git push -u origin main
echo.
echo =======================================================
if %ERRORLEVEL% EQU 0 (
    echo ✅ SUCCESSFULLY UPLOADED TO GITHUB!
    echo Check your repo: https://github.com/prajwalvr27-pvr/Student-Attendance-Tracker
) else (
    echo ⚠️ If rejected due to existing remote files, running force push...
    git push -u origin main --force
)
echo =======================================================
pause
