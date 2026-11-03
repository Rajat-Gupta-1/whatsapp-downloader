@echo off
setlocal
cd /d "%~dp0"
"%~dp0runtime\node.exe" "%~dp0src\main.js" --data-root "%LOCALAPPDATA%\ClientInvoiceInbox"
if errorlevel 1 pause
