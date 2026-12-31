Start-Sleep -Seconds 960
$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$env:FLEET_CONFIG = 'config.iproyal_anchor.json'
$env:POOL = 'iproyal'
$env:MAXC = '10'
Start-Process -FilePath 'node.exe' -ArgumentList 'fleet.mjs','--test','10' -WorkingDirectory $sc -WindowStyle Hidden -RedirectStandardOutput (Join-Path $sc 'armF_out.txt') -RedirectStandardError (Join-Path $sc 'armF_err.txt')
Add-Content -Path (Join-Path $sc 'armF_log.txt') -Value ((Get-Date).ToUniversalTime().ToString('HH:mm:ss') + ' armF launched (iproyal anchor co-watch, 10 sessions)')