@echo off
echo Building GlassQuill VS 2026 Edition with GCC...
echo.

REM Check if g++ is available
where g++ >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo GCC not found! Please install MinGW-w64 or add it to PATH.
    echo Download from: https://www.mingw-w64.org/
    pause
    exit /b 1
)

REM Set compiler flags for VS 2026 features
set CXXFLAGS=-std=c++17 -O2 -Wall -Wextra -DWIN32_LEAN_AND_MEAN -DUNICODE -D_UNICODE
set LIBS=-luser32 -lgdi32 -lopengl32 -ldwmapi -lws2_32

REM Build VS 2026 edition
echo Compiling VS 2026 Edition with GCC...
g++ %CXXFLAGS% src\glassquill-vs2026.cpp %LIBS% -o GlassQuill-VS2026.exe

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ✓ GlassQuill VS 2026 Edition built successfully!
    echo.
    echo Features included:
    echo • AI-Powered Development Assistant
    echo • Modern Fluent UI Design
    echo • Enhanced Performance Monitoring
    echo • VS 2026 Compatibility Layer
    echo • Advanced Text Rendering
    echo • Real-time AI Suggestions
    echo • Adaptive Paste Technology
    echo • AI-Assisted Debugging
    echo.
    echo Run: GlassQuill-VS2026.exe
    echo.
) else (
    echo.
    echo ✗ Build failed! Check for errors above.
    echo Make sure you have:
    echo • MinGW-w64 installed
    echo • OpenGL development libraries
    echo • Windows SDK headers
    echo.
)

pause
