@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
node read_counter.mjs 1>cd_before2.txt
type cd_before2.txt
start "" /b cmd /c "node fleet.mjs --test 10 1>fleet_out.txt 2>fleet_err.txt"
start "" /b node watch_counter.mjs
exit
