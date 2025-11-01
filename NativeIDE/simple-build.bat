@echo off
echo π Simple Build - Native IDE Pro...

REM Try MSVC first
where cl >nul 2>&1
if %ERRORLEVEL%==0 (
    echo Using MSVC compiler...
    cl /nologo /O2 /EHsc /W0 src\main.cpp /Fe:NativeIDE-Pro.exe kernel32.lib user32.lib gdi32.lib comctl32.lib shell32.lib comdlg32.lib
    goto :check
)

REM Try MinGW
where g++ >nul 2>&1
if %ERRORLEVEL%==0 (
    echo Using MinGW compiler...
    g++ -O2 -std=c++17 src\main.cpp -o NativeIDE-Pro.exe -luser32 -lgdi32 -lkernel32 -lcomctl32 -lshell32 -lcomdlg32
    goto :check
)

echo No compiler found!
pause
exit /b 1

:check
if exist NativeIDE-Pro.exe (
    echo ✅ SUCCESS: NativeIDE-Pro.exe built!
    echo Size: 
    for %%A in (NativeIDE-Pro.exe) do echo   %%~zA bytes
    echo.
    echo Starting IDE...
    start NativeIDE-Pro.exe
) else (
    echo ❌ Build failed
)
pause