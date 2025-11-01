@echo off
setlocal enabledelayedexpansion

REM D:\ only
if /i not "%~d0"=="D:" (
  echo This script must run from D:\ only.
  exit /b 1
)

title Cursor Safe Start (D:)

set "FLAGS=--disable-extensions --no-sandbox --disable-gpu-sandbox"
set "FOUND="
set "CURSOR_PATH_FILE=D:\cursor-multi-ai-extension\cursor-path.txt"

REM Optional: specify full path to Cursor.exe in cursor-path.txt
if exist "%CURSOR_PATH_FILE%" (
  for /f "usebackq delims=" %%L in ("%CURSOR_PATH_FILE%") do (
    if exist "%%~L" set "FOUND=%%~L"
  )
)

REM Fallback search in common D:\ locations
if not defined FOUND (
  for %%P in (
    "D:\Program Files\Cursor\Cursor.exe"
    "D:\Apps\Cursor\Cursor.exe"
    "D:\Cursor\Cursor.exe"
    "D:\Portable\Cursor\Cursor.exe"
  ) do (
    if exist %%~P (
      set "FOUND=%%~P"
      goto launch
    )
  )
)

:launch
if defined FOUND (
  echo Launching: %FOUND% %FLAGS%
  start "" "%FOUND%" %FLAGS%
) else (
  echo Cursor.exe not found on D:\.
  echo Put its full path in: %CURSOR_PATH_FILE%
  echo Or place a portable build under one of the checked D:\ paths.
)

endlocal