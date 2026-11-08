@echo off
setlocal
cd /d "%~dp0storefront" || exit /b 1
echo Shop:        http://127.0.0.1:3059/
echo Owner login: http://127.0.0.1:3059/admin
powershell.exe -NoProfile -Command "try { if ((Invoke-WebRequest -UseBasicParsing -TimeoutSec 15 http://127.0.0.1:3059/admin/login).Content.Contains('Owner sign in')) { exit 0 } } catch {}; exit 1"
if not errorlevel 1 (
  start "" http://127.0.0.1:3059/admin
  exit /b 0
)
echo Keep this window open while using the shop. Open the owner login above once Ready appears.
call npm.cmd run dev -- -p 3059
if errorlevel 1 pause

