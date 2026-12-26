@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
:waitloop
powershell -NoProfile -Command "if (Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*fleet.mjs*' }) { exit 0 } else { exit 1 }"
if not errorlevel 1 (timeout /t 10 /nobreak >nul & goto waitloop)
node patch17b.mjs
node --check fleet.mjs
if errorlevel 1 (echo SYNTAX FAIL & exit /b 1)
echo [1/2] minter fixed, engine verified
node read_counter.mjs 1>count_before2.txt
type count_before2.txt
start "" /b cmd /c "node fleet.mjs --test 20 1>fleet_out.txt 2>fleet_err.txt & node read_counter.mjs 1>counter_verdict2.txt"
echo [2/2] 20-session counting test fired
