@echo off
echo Running Integration Tests
echo ==========================
echo.

echo Starting server...
start /B node server\basic-server.js

echo Waiting for server...
ping 127.0.0.1 -n 5 >nul

echo Running tests...
node test\integration.test.js

echo.
echo Tests complete
ping 127.0.0.1 -n 2 >nul
exit /b 0
