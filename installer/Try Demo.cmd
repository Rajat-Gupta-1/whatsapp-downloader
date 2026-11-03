@echo off
setlocal
cd /d "%~dp0"
"%~dp0runtime\node.exe" "%~dp0src\main.js" --data-root "%LOCALAPPDATA%\ClientInvoiceInbox" --demo
if errorlevel 1 pause
