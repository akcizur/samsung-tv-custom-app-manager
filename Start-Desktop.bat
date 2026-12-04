@echo off
setlocal
cd /d "%~dp0desktop"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 24 LTS from https://nodejs.org/
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Repair your Node.js installation and try again.
  pause
  exit /b 1
)

if not exist "node_modules\electron\dist\electron.exe" (
  call :install
  if errorlevel 1 exit /b 1
) else if not exist "node_modules\ws\package.json" (
  call :install
  if errorlevel 1 exit /b 1
)

call npm start
if errorlevel 1 (
  echo.
  echo Samsung TV Manager did not start. Review the error above.
  pause
  exit /b 1
)
exit /b 0

:install
echo Preparing Samsung TV Manager dependencies...
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo.
  echo Dependency installation failed. Check your internet connection and try again.
  pause
  exit /b 1
)
exit /b 0
