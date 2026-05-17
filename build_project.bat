@echo off
REM Finance Tracker - Build Script
REM This script builds the Finance Tracker project using Maven

setlocal enabledelayedexpansion

echo.
echo ========================================
echo Finance Tracker - Build Project
echo ========================================
echo.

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

javac -version >nul 2>&1
if errorlevel 1 (
    echo.
    echo ERROR: javac is not installed or not in PATH
    echo Please install a Java JDK, not only a JRE
    echo.
    pause
    exit /b 1
)

echo.
echo Building project...
echo.

REM Prefer Maven when available, otherwise compile directly with javac.
mvn --version >nul 2>&1
if not errorlevel 1 (
    mvn clean package -DskipTests
    goto after_build
)

echo Maven was not found. Falling back to javac build.
echo.

if not exist "lib\mysql-connector-j-8.0.33.jar" (
    echo ERROR: MySQL connector not found at lib\mysql-connector-j-8.0.33.jar
    echo.
    pause
    exit /b 1
)

if not exist "target" mkdir target
if exist "target\classes" rmdir /s /q "target\classes"
mkdir "target\classes"

powershell -NoProfile -Command "Get-ChildItem -Path 'src/main/java' -Recurse -Filter '*.java' | ForEach-Object { [char]34 + ($_.FullName.Replace('\','/')) + [char]34 } | Set-Content -Path 'target/sources.txt' -Encoding ASCII"
if errorlevel 1 goto after_build

javac -encoding UTF-8 -cp "lib\mysql-connector-j-8.0.33.jar" -d "target\classes" @"target\sources.txt"
if errorlevel 1 goto after_build

if exist "src\main\resources" xcopy "src\main\resources" "target\classes" /E /I /Y >nul

echo Main-Class: com.financetracker.api.ApiServer> "target\manifest.txt"
echo Class-Path: ../lib/mysql-connector-j-8.0.33.jar>> "target\manifest.txt"

set "JAR_TOOL="
for %%J in (jar.exe) do if not "%%~$PATH:J"=="" set "JAR_TOOL=%%~$PATH:J"
if not defined JAR_TOOL if defined JAVA_HOME if exist "%JAVA_HOME%\bin\jar.exe" set "JAR_TOOL=%JAVA_HOME%\bin\jar.exe"
if not defined JAR_TOOL (
    for /d %%D in ("C:\Program Files\Java\jdk*") do (
        if exist "%%~fD\bin\jar.exe" set "JAR_TOOL=%%~fD\bin\jar.exe"
    )
)

if not defined JAR_TOOL (
    echo ERROR: jar.exe was not found. Please install a full Java JDK or set JAVA_HOME.
    goto after_build
)

set "APP_JAR=target\finance-tracker-1.0-SNAPSHOT-jar-with-dependencies.jar"
set "TEMP_JAR=target\finance-tracker-build.tmp.jar"
if exist "!TEMP_JAR!" del /q "!TEMP_JAR!" >nul 2>&1

"!JAR_TOOL!" cfm "!TEMP_JAR!" "target\manifest.txt" -C "target\classes" .
if errorlevel 1 goto after_build

if exist "!APP_JAR!" (
    del /q "!APP_JAR!" >nul 2>&1
    if errorlevel 1 (
        del /q "!TEMP_JAR!" >nul 2>&1
        echo ERROR: The Java API JAR is currently in use.
        echo Close the run_application.bat window or stop the Java API, then run build_project.bat again.
        goto after_build
    )
)

move /Y "!TEMP_JAR!" "!APP_JAR!" >nul

:after_build

if errorlevel 1 (
    echo.
    echo ERROR: Build failed!
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================
echo Build completed successfully!
echo ========================================
echo.
echo Next steps:
echo 1. Set up the database: run_database_setup.bat
echo 2. Run the Java API: run_application.bat
echo 3. Run the React UI: npm install && npm run dev
echo.
pause
