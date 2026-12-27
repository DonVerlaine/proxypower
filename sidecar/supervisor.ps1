$ErrorActionPreference = 'Continue'
$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$log = Join-Path $sc 'supervisor_log.txt'
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
$Floor = 55; $MaxDeploy = 3; $CooldownMin = 12
$hold = 0; $deploys = 0; $lastDeploy = $null
Add-Content $log ('SUPERVISOR START ' + (Get-Date).ToUniversalTime().ToString('s') + ' floor=' + $Floor)
for ($i = 0; $i -lt 240; $i++) {
  $ts = (Get-Date).ToUniversalTime().ToString('HH:mm:ss')
  $counter = -1
  try {
    $html = Invoke-WebRequest -Uri 'https://www.youtube.com/watch?v=eBkBodAO9a8' -UseBasicParsing -Headers @{ 'User-Agent' = $ua } -TimeoutSec 20
    $counter = [int][regex]::Match($html.Content, '"viewCount":"(\d+)"').Groups[1].Value
  } catch { Add-Content $log ('{0} READ-ERR {1}' -f $ts, $_.Exception.Message); Start-Sleep -Seconds 30; continue }
  $alive = Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*fleet.mjs*' }
  $state = 'idle'; if ($alive) { $state = 'fleet-running' }
  if ($counter -ge $Floor) { $hold++; $state = $state + ' hold=' + $hold } else { if ($hold -gt 0) { Add-Content $log ('{0} VOID-DIP counter={1} (was holding {2})' -f $ts, $counter, $hold) }; $hold = 0 }
  Add-Content $log ('{0} counter={1} {2}' -f $ts, $counter, $state)
  if ($hold -ge 12) { Add-Content $log ('{0} VERDICT=CONFIRMED_HOLD counter={1}' -f $ts, $counter); break }
  if (-not $alive -and $hold -eq 0 -and $deploys -lt $MaxDeploy) {
    $ready = ($lastDeploy -eq $null) -or (((Get-Date) - $lastDeploy).TotalMinutes -ge $CooldownMin)
    if ($ready) {
      $deploys++
      Add-Content $log ('{0} DEPLOY {1} (6 sessions, window 4min, free3 pool)' -f $ts, $deploys)
      $env:FLEET_CONFIG = 'config.free3.json'
      $out = Join-Path $sc ('deploy' + $deploys + '_out.txt'); $err = Join-Path $sc ('deploy' + $deploys + '_err.txt')
      Start-Process -FilePath 'node' -ArgumentList 'fleet.mjs','--run','6','--window','4' -WorkingDirectory $sc -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err
      $env:FLEET_CONFIG = $null
      $lastDeploy = Get-Date
    }
  }
  Start-Sleep -Seconds 30
}
Add-Content $log ('SUPERVISOR EXIT ' + (Get-Date).ToUniversalTime().ToString('s') + ' deploys=' + $deploys)
