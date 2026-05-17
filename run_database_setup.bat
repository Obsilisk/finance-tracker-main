@echo off
REM Finance Tracker - Database Setup Script
REM This script sets up the MySQL database for Finance Tracker

setlocal enabledelayedexpansion

echo.
echo ========================================
echo Finance Tracker - Database Setup
echo ========================================
echo.

REM Check if MySQL is installed
mysql --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: MySQL client is not installed or not in PATH
    echo Please install MySQL Server and ensure mysql.exe is in your PATH
    echo.
    echo To add MySQL to PATH:
    echo 1. Find your MySQL installation directory
    echo 2. Add the 'bin' folder to your system PATH
    echo.
    pause
    exit /b 1
)

echo.
echo This script will create the Finance Tracker database.
echo You will be prompted for your MySQL root password.
echo.

REM Run the schema.sql file
echo Running database schema...
mysql -u root -p < "src\main\resources\schema.sql"

if errorlevel 1 (
    echo.
    echo ERROR: Database setup failed!
    echo Please check your MySQL connection and try again.
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo Database setup completed successfully!
echo ========================================
echo.
echo The following were created:
echo - Database: expense_tracker
echo - Table: users (with id, username, password)
echo - Table: transactions (with user_id, type, category, amount, description, date)
echo.
echo Default credentials:
echo - Username: root
echo - Password: root
echo.
echo You can now run the application: run_application.bat
echo.
pause
