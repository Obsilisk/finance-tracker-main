@echo off
REM Finance Tracker - React UI Launcher
REM This script starts the Vite development server.

setlocal enabledelayedexpansion

npm --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo ERROR: npm is not installed or not in PATH
    echo Please install Node.js and npm
    echo.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo.
    echo Installing frontend dependencies...
    echo.
    npm install
    if errorlevel 1 (
        echo.
        echo ERROR: npm install failed
        echo.
        pause
        exit /b 1
    )
)

echo.
echo Starting React UI...
echo UI URL: http://localhost:5173
echo Java API expected at: http://localhost:8080/api
echo.
npm run dev

pause
