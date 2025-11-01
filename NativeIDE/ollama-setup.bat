@echo off
echo Setting up Ollama for Native IDE...

REM Download Ollama if not installed
where ollama >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Downloading Ollama...
    curl -L https://ollama.ai/download/windows -o ollama-setup.exe
    start ollama-setup.exe
    echo Please install Ollama and run this script again
    pause
    exit /b 1
)

echo Starting Ollama service...
start /B ollama serve

timeout /t 3

echo Pulling CodeLlama model...
ollama pull codellama:7b

echo Ollama ready for Native IDE!
echo API endpoint: http://localhost:11434
pause