@echo off
REM ====================================================================
REM CareerConnect - Java Build & Compilation Script
REM ====================================================================

echo ===================================================
echo   Building CareerConnect Web Application
echo ===================================================
echo.

if not exist "bin" mkdir bin

echo Compiling Java source files...
javac -encoding UTF-8 -cp "lib\*;src\main\resources" -d bin src\main\java\com\careerconnect\config\*.java src\main\java\com\careerconnect\util\*.java src\main\java\com\careerconnect\model\*.java src\main\java\com\careerconnect\dao\*.java src\main\java\com\careerconnect\servlet\*.java src\main\java\com\careerconnect\server\*.java src\main\java\servlet\*.java

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Compilation failed! Please check Java compiler output above.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo Copying resource properties & schemas to bin...
copy src\main\resources\*.* bin\ >nul 2>&1

echo.
echo ===================================================
echo   Build Successful! Output in bin/
echo   To launch the server, run: run.bat
echo ===================================================
pause
