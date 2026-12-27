@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
:loop
node fleet.mjs --run 6 --window 5 1>fleet_out.txt 2>fleet_err.txt
node read_counter.mjs 1>>counter_loop.txt
type counter_loop.txt | find "COUNTER="
for /f "tokens=2 delims== " %%a in ('type counter_loop.txt') do set LASTVIEW=%%a
if %LASTVIEW% LSS 55 goto :loop
echo TARGET REACHED: %LASTVIEW% VIEWS
