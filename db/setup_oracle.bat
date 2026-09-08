@echo off
REM ====================================================================
REM CareerConnect - Oracle Database Setup Script
REM Executes schema and seed data against Oracle Database using SQL*Plus
REM ====================================================================

echo ===================================================
echo   CareerConnect Oracle Database Setup
echo ===================================================
echo.

set /p DB_USER=Enter Oracle Username [system]: 
if "%DB_USER%"=="" set DB_USER=system

set /p DB_PASS=Enter Oracle Password [harish]: 
if "%DB_PASS%"=="" set DB_PASS=harish

set /p DB_HOST=Enter Oracle Host [localhost]: 
if "%DB_HOST%"=="" set DB_HOST=localhost

set /p DB_PORT=Enter Oracle Port [1521]: 
if "%DB_PORT%"=="" set DB_PORT=1521

set /p DB_SID=Enter Oracle SID / Service Name [xe]: 
if "%DB_SID%"=="" set DB_SID=xe

echo.
echo Connecting to Oracle: %DB_USER%@//%DB_HOST%:%DB_PORT%/%DB_SID%
echo Running DDL Schema...

sqlplus -s %DB_USER%/%DB_PASS%@//%DB_HOST%:%DB_PORT%/%DB_SID% @oracle_schema.sql

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to run schema. Please verify your Oracle credentials and SQL*Plus installation.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo Running Seed Data...
sqlplus -s %DB_USER%/%DB_PASS%@//%DB_HOST%:%DB_PORT%/%DB_SID% @oracle_seed_data.sql

echo.
echo ===================================================
echo   Database setup completed successfully!
echo ===================================================
pause
