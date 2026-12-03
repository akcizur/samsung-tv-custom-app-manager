@echo off
setlocal
cd /d "%~dp0desktop"

if not exist "node_modules\electron\dist\electron.exe" (
  echo First launch: installing Samsung TV Manager desktop requirements...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo Dependency installation failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

call npm start
if errorlevel 1 (
  echo.
  echo Samsung TV Manager did not start. Review the error above.
  pause
  exit /b 1
)
