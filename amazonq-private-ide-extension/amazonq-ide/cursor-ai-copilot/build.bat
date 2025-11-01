@echo off
echo Building Cursor AI Copilot Extension...

echo Installing dependencies...
call npm install

echo Compiling TypeScript...
call npm run compile

echo Building extension package...
call npx vsce package

echo Build complete! Check the generated .vsix file.
pause
