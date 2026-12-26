@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
node read_counter.mjs 1>count_before.txt
start "" /b cmd /c "node fleet.mjs --test 12 1>fleet_out.txt 2>fleet_err.txt & node read_counter.mjs 1>counter_verdict.txt"
exit
