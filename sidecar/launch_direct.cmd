@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar"
start "" /b cmd /c "node capture11.mjs 1>c11out.txt 2>c11err.txt"
exit
