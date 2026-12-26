@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
node patch19.mjs
node --check fleet.mjs
if errorlevel 1 (echo SYNTAX FAIL & exit /b 1)
node fleet.mjs --test 2 1>fleet_out.txt 2>fleet_err.txt
type fleet_err.txt | findstr /C:"[dbg]" /C:"minter"
type fleet_out.txt
node read_counter.mjs 1>counter_fix.txt
type counter_fix.txt
echo FIXTEST COMPLETE
