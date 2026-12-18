@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto dependencies
echo Setting up Stash...
py -3 -m venv .venv 2>nul
if errorlevel 1 python -m venv .venv
if not exist ".venv\Scripts\python.exe" goto failed
:dependencies
".venv\Scripts\python.exe" -c "import flask" 2>nul
if not errorlevel 1 goto launch
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto failed
:launch
echo Keep this window open. Use Ctrl+C to stop Stash.
".venv\Scripts\python.exe" app.py
if errorlevel 1 goto failed
exit /b
:failed
echo Check Python 3.10 or newer and your internet connection for first setup.
pause
