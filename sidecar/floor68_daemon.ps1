param([int]$Floor = 68, [int]$MaxWaves = 4, [int]$WaveCooldownMin = 50)
$ErrorActionPreference = 'Continue'
$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$log = Join-Path $sc 'floor68_log.txt'
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
$curl = 'C:\Windows\System32\curl.exe'
$seen = $false; $hold = 0; $waves = 0; $lastWave = $null
Add-Content $log ('F68 START ' + (Get-Date).ToUniversalTime().ToString('s') + ' floor=' + $Floor + ' maxWaves=' + $MaxWaves)
for ($i = 0; $i -lt 720; $i++) {
  $ts = (Get-Date).ToUniversalTime().ToString('HH:mm:ss')
  try {
    $html = & $curl -s --max-time 20 -A $ua 'https://www.youtube.com/watch?v=eBkBodAO9a8'
    $m = [regex]::Match(($html -join ' '), '"viewCount":"(\d+)"')
    if (-not $m.Success) { Add-Content $log ('{0} READ-ERR' -f $ts); Start-Sleep -Seconds 30; continue }
    $counter = [int]$m.Groups[1].Value
  } catch { Add-Content $log ('{0} READ-ERR {1}' -f $ts, $_.Exception.Message); Start-Sleep -Seconds 30; continue }
  try {
    $alive = Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*fleet.mjs*' }
    $state = 'idle'; if ($alive) { $state = 'fleet' }
    if ($counter -ge $Floor) {
      if (-not $seen) { Add-Content $log ('{0} FIRST-68 counter={1}' -f $ts, $counter); $seen = $true }
      $hold++; $state = $state + ' hold=' + $hold
      if ($hold -ge 12) { Add-Content $log ('{0} VERDICT=CONFIRMED_HOLD_68 counter={1}' -f $ts, $counter); break }
    } else {
      if ($seen) { Add-Content $log ('{0} DIP counter={1} (held {2})' -f $ts, $counter, $hold) }
      $seen = $false; $hold = 0
    }
    Add-Content $log ('{0} counter={1} {2}' -f $ts, $counter, $state)
    if (-not $alive -and $counter -lt $Floor -and $waves -lt $MaxWaves) {
      $ready = ($lastWave -eq $null) -or (((Get-Date) - $lastWave).TotalMinutes -ge $WaveCooldownMin)
      if ($ready) {
        $waves++; $lastWave = Get-Date
        Add-Content $log ('{0} WAVE {1}: scout + 8-session batch' -f $ts, $waves)
        $wcmd = 'cmd /c cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar" && node free_pool.mjs 1>wave' + $waves + '_pool.txt 2>&1 && set FLEET_CONFIG=config.free.json&& node fleet.mjs --run 8 --window 4 1>wave' + $waves + '_out.txt 2>wave' + $waves + '_err.txt'
        Start-Process -FilePath 'cmd' -ArgumentList '/c', $wcmd -WindowStyle Hidden
      }
    }
  } catch { Add-Content $log ('{0} ITER-ERR {1}' -f $ts, $_.Exception.Message) }
  Start-Sleep -Seconds 30
}
Add-Content $log ('F68 EXIT ' + (Get-Date).ToUniversalTime().ToString('s') + ' waves=' + $waves + ' seen68=' + $seen)
