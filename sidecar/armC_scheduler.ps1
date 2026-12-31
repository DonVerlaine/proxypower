Start-Sleep -Seconds 480
$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$env:FLEET_CONFIG = 'config.iproyal_multi.json'
$env:POOL = 'iproyal'
$env:MAXC = '10'
Start-Process -FilePath 'node.exe' -ArgumentList 'fleet.mjs','--test','10' -WorkingDirectory $sc -WindowStyle Hidden -RedirectStandardOutput (Join-Path $sc 'armC_out.txt') -RedirectStandardError (Join-Path $sc 'armC_err.txt')
Add-Content -Path (Join-Path $sc 'armC_log.txt') -Value ((Get-Date).ToUniversalTime().ToString('HH:mm:ss') + ' armC launched (iproyal multi-loop x3, 10 sessions)')