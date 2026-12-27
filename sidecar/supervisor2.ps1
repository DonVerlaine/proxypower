$ErrorActionPreference = 'Continue'
$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$log = Join-Path $sc 'supervisor_log.txt'
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
param([int]$Floor = 55, [int]$MaxDeploy = 3, [int]$CooldownMin = 12)
$hold = 0; $deploys = 0; $lastDeploy = $null
$curl = 'C:\Windows\System32\curl.exe'
Add-Content $log ('SUPERVISOR-V2 START ' + (Get-Date).ToUniversalTime().ToString('s') + ' floor=' + $Floor)
for ($i = 0; $i -lt 240; $i++) {
  $ts = (Get-Date).ToUniversalTime().ToString('HH:mm:ss')
  try {
    $html = & $curl -s --max-time 20 -A $ua 'https://www.youtube.com/watch?v=eBkBodAO9a8'
    $m = [regex]::Match(($html -join ' '), '"viewCount":"(\d+)"')
    if (-not $m.Success) { Add-Content $log ('{0} READ-ERR no-viewcount' -f $ts); Start-Sleep -Seconds 30; continue }
    $counter = [int]$m.Groups[1].Value
  } catch { Add-Content $log ('{0} READ-ERR {1}' -f $ts, $_.Exception.Message); Start-Sleep -Seconds 30; continue }
  try {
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
        $env:FLEET_CONFIG = 'config.free.json'
        $out = Join-Path $sc ('deploy' + $deploys + '_out.txt'); $err = Join-Path $sc ('deploy' + $deploys + '_err.txt')
        Start-Process -FilePath 'node' -ArgumentList 'fleet.mjs','--run','6','--window','4' -WorkingDirectory $sc -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err
        $env:FLEET_CONFIG = $null
        $lastDeploy = Get-Date
      }
    }
  } catch { Add-Content $log ('{0} ITER-ERR {1}' -f $ts, $_.Exception.Message) }
  Start-Sleep -Seconds 30
}
Add-Content $log ('SUPERVISOR EXIT ' + (Get-Date).ToUniversalTime().ToString('s') + ' deploys=' + $deploys)
