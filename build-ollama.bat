@echo off
echo Building native C++ Ollama wrapper...

REM Find Visual Studio
for /f "tokens=*" %%i in ('"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -property installationPath') do set VS_PATH=%%i
call "%VS_PATH%\VC\Auxiliary\Build\vcvars64.bat" >nul

REM Compile
cl /O2 /MT ollama-wrapper.cpp /Fe:ollama.exe wininet.lib

if exist ollama.exe (
    echo Success! Created ollama.exe
    echo.
    echo Usage:
    echo   ollama list
    echo   ollama run llama2 "Hello world"
    echo   ollama chat llama2 "What is AI?"
    echo.
    echo Copy to PATH or use directly: .\ollama.exe
) else (
    echo Build failed
)

pause