@echo off
rem Zyro dev launcher: API, WORKER aur FRONTEND teen alag windows mein kholta hai.
rem Is file ko zyro folder mein rakhein (jahan backend aur frontend folders hain).

start "ZYRO API" cmd /k "cd /d %~dp0backend && npm run dev"
start "ZYRO WORKER" cmd /k "cd /d %~dp0backend && "
start "ZYRO FRONTEND" cmd /k "cd /d %~dp0frontend && npm runnpm run dev:worker dev"
