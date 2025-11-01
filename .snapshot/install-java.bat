@echo off
echo Installing Java 21...

REM Try winget first
winget install EclipseAdoptium.Temurin.21.JDK

REM If winget fails, provide manual instructions
if %ERRORLEVEL% NEQ 0 (
    echo Winget failed. Manual install:
    echo 1. Download from: https://adoptium.net/temurin/releases/?version=21
    echo 2. Install and restart terminal
    echo 3. Run: java --source 21 btnBuilder.java
)

pause