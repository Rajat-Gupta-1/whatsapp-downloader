@echo off
setlocal
cd /d "%~dp0.."
node pilot\launch.js
if errorlevel 1 pause
