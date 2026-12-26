@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
findstr /C:"extractJson(page" fleet.mjs >nul 2>&1
if errorlevel 1 node patch17.mjs
node --check fleet.mjs
if errorlevel 1 (echo SYNTAX FAIL & exit /b 1)
echo [1/3] engine verified
node read_counter.mjs 1>count_before.txt
type count_before.txt
echo [2/3] firing 20 sessions (fixed minter + SABR + full stack)
start "" /b cmd /c "node fleet.mjs --test 20 1>fleet_out.txt 2>fleet_err.txt & node read_counter.mjs 1>counter_verdict.txt"
exit
