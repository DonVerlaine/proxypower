param([int]$Floor = 63, [int]$MaxCycles = 4)
$ErrorActionPreference = 'Continue'
$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$log = Join-Path $sc 'stage2_log.txt'
$curl = 'C:\Windows\System32\curl.exe'
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
function GetCounter { try { $html = & $curl -s --max-time 20 -A $ua 'https://www.youtube.com/watch?v=eBkBodAO9a8'; $m = [regex]::Match(($html -join ' '), '"viewCount":"(\d+)"'); if ($m.Success) { return [int]$m.Groups[1].Value } } catch {} ; return -1 }
function SupRunning { $sup = Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*supervisor2.ps1*' }; return [bool]$sup }
Add-Content $log ('STAGE2 START ' + (Get-Date).ToUniversalTime().ToString('s') + ' floor=' + $Floor + ' maxCycles=' + $MaxCycles)
for ($i = 0; $i -lt 240 -and (SupRunning); $i++) { Start-Sleep -Seconds 45 }
Add-Content $log ('{0} prior-supervisor-clear counter={1}' -f (Get-Date).ToUniversalTime().ToString('HH:mm:ss'), (GetCounter))
$cycle = 0
while ($cycle -lt $MaxCycles) {
  $c0 = GetCounter
  Add-Content $log ('{0} cycle={1} precheck counter={2}' -f (Get-Date).ToUniversalTime().ToString('HH:mm:ss'), ($cycle + 1), $c0)
  if ($c0 -ge $Floor) {
    $holds = 0
    for ($i = 0; $i -lt 10; $i++) {
      Start-Sleep -Seconds 60
      $c = GetCounter
      if ($c -ge $Floor) { $holds++ } else { Add-Content $log ('{0} DIP during confirm counter={1}' -f (Get-Date).ToUniversalTime().ToString('HH:mm:ss'), $c); break }
    }
    if ($holds -ge 10) { Add-Content $log ('{0} STAGE2 VERDICT=CONFIRMED_HOLD_{1}' -f (Get-Date).ToUniversalTime().ToString('s'), $Floor); break }
  }
  $cycle++
  Add-Content $log ('{0} CYCLE {1}: scout + supervisor wave' -f (Get-Date).ToUniversalTime().ToString('HH:mm:ss'), $cycle)
  & cmd /c 'cd /d "C:\Users\Don Verlaine\Documents\proxypower\sidecar" && node free_pool.mjs 1>>stage2_scout.txt 2>&1'
  Add-Content $log ('{0} scout done, launching supervisor' -f (Get-Date).ToUniversalTime().ToString('HH:mm:ss'))
  Start-Process -FilePath 'powershell' -ArgumentList '-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',(Join-Path $sc 'supervisor2.ps1'),'-Floor',"$Floor",'-MaxDeploy','3','-CooldownMin','20' -WindowStyle Hidden
  for ($i = 0; $i -lt 260 -and (SupRunning); $i++) { Start-Sleep -Seconds 45 }
  Add-Content $log ('{0} supervisor wave finished, counter={1}' -f (Get-Date).ToUniversalTime().ToString('HH:mm:ss'), (GetCounter))
}
Add-Content $log ('STAGE2 EXIT ' + (Get-Date).ToUniversalTime().ToString('s') + ' cycles_used=' + $cycle)
