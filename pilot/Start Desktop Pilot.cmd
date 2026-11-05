@echo off
setlocal
set "PILOT_NODE=%~dp0..\.build\desktop-pilot\runtime\node.exe"
if not exist "%PILOT_NODE%" (
    echo The bundled pilot runtime is missing. Rebuild the desktop pilot.
    if not defined INBOX_DESKTOP_VERIFY pause
    exit /b 1
)
if defined INBOX_DESKTOP_VERIFY (
    "%PILOT_NODE%" "%~dp0launch.js" --verify
    exit /b
)
"%PILOT_NODE%" "%~dp0launch.js"
if errorlevel 1 (
    pause
    exit /b 1
)
