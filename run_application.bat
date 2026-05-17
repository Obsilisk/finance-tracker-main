@echo off
REM Finance Tracker - Java API Launcher
REM This script runs the Java API used by the React UI

setlocal enabledelayedexpansion

REM Check if Java is installed
java -version >nul 2>&1
if errorlevel 1 (
    echo.
    echo ERROR: Java is not installed or not in PATH
    echo Please install Java JDK 11 or higher
    echo Download from: https://www.oracle.com/java/technologies/downloads/
    echo.
    pause
    exit /b 1
)

REM Check if JAR file exists
if not exist "target\finance-tracker-1.0-SNAPSHOT-jar-with-dependencies.jar" (
    echo.
    echo ERROR: JAR file not found at target\finance-tracker-1.0-SNAPSHOT-jar-with-dependencies.jar
    echo Please run build_project.bat first
    echo.
    pause
    exit /b 1
)

REM Run the Java API
echo.
echo Starting Finance Tracker Java API...
echo API URL: http://localhost:8080/api
echo Health:  http://localhost:8080/api/health
echo.
echo Make sure MySQL is running and the expense_tracker schema exists.
echo.
java -jar "target\finance-tracker-1.0-SNAPSHOT-jar-with-dependencies.jar"

REM If we reach here, the API has stopped
echo.
echo Java API stopped.
pause
