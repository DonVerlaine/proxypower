@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
node read_counter.mjs 1>count_before3.txt
type count_before3.txt
start "" /b cmd /c "node fleet.mjs --test 12 1>fleet_out.txt 2>fleet_err.txt & timeout /t 30 /nobreak >nul & node read_counter.mjs 1>counter_verdict3.txt"
exit
