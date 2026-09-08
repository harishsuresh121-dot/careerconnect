@echo off
REM ====================================================================
REM CareerConnect - Instant Server Launcher Script
REM ====================================================================

echo ===================================================
echo   Launching CareerConnect Web Server
echo ===================================================
echo.

if not exist "bin\com\careerconnect\server\EmbeddedServer.class" (
    echo Binaries not found. Building project first...
    call build.bat
)

echo Starting embedded server on port 8080...
echo Access the application at: http://localhost:8080
echo.

java -cp "bin;lib\*;src\main\resources" com.careerconnect.server.EmbeddedServer 8080

pause
