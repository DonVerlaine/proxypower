$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$log = Join-Path $sc 'armD_log.txt'
$deadline = (Get-Date).AddMinutes(25)
$pool = @()
while ((Get-Date) -lt $deadline) {
  try {
    $raw = Get-Content (Join-Path $sc 'pool_live.json') -Raw -ErrorAction Stop
    $parsed = ConvertFrom-Json $raw
    if ($parsed -is [System.Array]) { $pool = @($parsed) }
  } catch {}
  if ($pool.Count -ge 30) { break }
  Start-Sleep -Seconds 20
}
Add-Content -Path $log -Value ((Get-Date).ToUniversalTime().ToString('HH:mm:ss') + ' pool_count=' + $pool.Count)
if ($pool.Count -ge 30) {
  $newest = @($pool | Select-Object -Last 30)
  $tmpl = Get-Content (Join-Path $sc 'config.free.json') -Raw | ConvertFrom-Json
  $tmpl.pools.free.proxies = $newest
  $tmpl.loops = 1
  $tmpl.cohorts.solo = 1; $tmpl.cohorts.anchor = 0; $tmpl.cohorts.catalog = 0
  $cfgPath = Join-Path $sc 'config.free_localD.json'
  $tmpl | ConvertTo-Json -Depth 6 | Set-Content -Path $cfgPath
  Add-Content -Path $log -Value ((Get-Date).ToUniversalTime().ToString('HH:mm:ss') + ' launching armD sessions=30')
  $env:FLEET_CONFIG = 'config.free_localD.json'
  $env:POOL = 'free'
  $env:MAXC = '25'
  $p = Start-Process -FilePath 'node.exe' -ArgumentList 'fleet.mjs','--test','30' -WorkingDirectory $sc -WindowStyle Hidden -RedirectStandardOutput (Join-Path $sc 'armD_out.txt') -RedirectStandardError (Join-Path $sc 'armD_err.txt') -PassThru
  Add-Content -Path $log -Value ((Get-Date).ToUniversalTime().ToString('HH:mm:ss') + ' armD pid=' + $p.Id)
} else {
  Add-Content -Path $log -Value ((Get-Date).ToUniversalTime().ToString('HH:mm:ss') + ' pool never filled; armD skipped')
}