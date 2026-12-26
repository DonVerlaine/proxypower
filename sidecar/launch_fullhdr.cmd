@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
node read_counter.mjs 1>count_before4.txt
type count_before4.txt
start "" /b cmd /c "node fleet.mjs --test 12 1>fleet_out.txt 2>fleet_err.txt & timeout /t 45 /nobreak >nul & node read_counter.mjs 1>counter_verdict4.txt"
exit
