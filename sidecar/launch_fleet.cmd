@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
start "" /b cmd /c "node fleet.mjs --test 200 1>fleet_out.txt 2>fleet_err.txt"
exit
