@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
set POOL=residential
node read_counter.mjs 1>cb1.txt
type cb1.txt
start "" /b cmd /c "node fleet.mjs --test 12 1>fleet_out.txt 2>fleet_err.txt & timeout /t 600 /nobreak >nul & node read_counter.mjs 1>cv1.txt"
echo ITER1 FIRED - verdict lands in cv1.txt in ~10-12 min
