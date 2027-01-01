@echo off
rem Starts the MITS dashboard (API + website) and opens it in the browser.
rem To stop it, close the two minimized windows: "MITS API" and "MITS Website".
setlocal
set "API_PORT=8017"
set "SITE=http://localhost:5173/"
cd /d "%~dp0"

if not exist "venv\Scripts\python.exe" (
  echo Python environment not found. Follow step 2 of README.md first.
  pause
  exit /b 1
)
if not exist "frontend\node_modules\vite" (
  echo Website packages not found. Run "npm install" in the frontend folder first.
  pause
  exit /b 1
)

call :api_up
if errorlevel 1 start "MITS API" /min /d "%~dp0." cmd /k venv\Scripts\python.exe -m uvicorn api.main:app --host 127.0.0.1 --port %API_PORT%
call :site_up
if errorlevel 1 start "MITS Website" /min /d "%~dp0frontend" cmd /k npm run dev -- --port 5173 --strictPort

echo Starting the dashboard...
set /a TRIES=0
:wait
call :api_up && call :site_up && goto ready
set /a TRIES+=1
if %TRIES% geq 45 (
  echo The dashboard did not start. Check the "MITS API" and "MITS Website" windows for the error.
  pause
  exit /b 1
)
ping -n 2 127.0.0.1 >nul
goto wait

:ready
start "" "%SITE%"
exit /b 0

:api_up
curl -s -m 3 http://127.0.0.1:%API_PORT%/api/semesters 2>nul | findstr /c:"semesters" >nul
exit /b %errorlevel%

:site_up
curl -s -m 3 %SITE% 2>nul | findstr /c:"MITS results" >nul
exit /b %errorlevel%
