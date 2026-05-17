@echo off
REM Finance Tracker - Quick Start Guide
REM This script helps you get started with the Finance Tracker application

setlocal enabledelayedexpansion

:menu
cls
echo.
echo ========================================
echo   Finance Tracker - Quick Start Menu
echo ========================================
echo.
echo 1. Set up database
echo 2. Build project
echo 3. Run Java API
echo 4. Run React UI
echo 5. View README
echo 6. Exit
echo.
set /p choice="Enter your choice (1-6): "

if "%choice%"=="1" (
    call run_database_setup.bat
    goto menu
)

if "%choice%"=="2" (
    call build_project.bat
    goto menu
)

if "%choice%"=="3" (
    call run_application.bat
    goto menu
)

if "%choice%"=="4" (
    call run_web_ui.bat
    goto menu
)

if "%choice%"=="5" (
    if exist README.md (
        start notepad README.md
    ) else (
        echo README.md not found
        pause
    )
    goto menu
)

if "%choice%"=="6" (
    echo.
    echo Goodbye!
    echo.
    exit /b 0
)

echo Invalid choice. Please try again.
pause
goto menu
