@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
node read_counter.mjs 1>count_before5.txt
type count_before5.txt
start "" /b cmd /c "node fleet.mjs --test 8 1>fleet_out.txt 2>fleet_err.txt & timeout /t 40 /nobreak >nul & node read_counter.mjs 1>counter_final.txt"
echo BATCH FIRED - counter_final.txt lands in ~3 min
