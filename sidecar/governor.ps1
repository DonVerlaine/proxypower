$log = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\governor_log.txt'
function Log($m) { Add-Content $log ("{0} {1}" -f (Get-Date -Format 'HH:mm:ss'), $m) }
Log 'RAM GOVERNOR START'
while ($true) {
  try {
    $os = Get-CimInstance Win32_OperatingSystem
    $freeGB = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
    $cap = 120
    if ($freeGB -gt 1.5) { $cap = 1300 } elseif ($freeGB -gt 1.0) { $cap = 800 } elseif ($freeGB -gt 0.6) { $cap = 450 } elseif ($freeGB -gt 0.3) { $cap = 250 }
    $prev = 0
    try { $prev = (Get-Content 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\maxc_cap.json' -Raw | ConvertFrom-Json).cap } catch {}
    if ($prev -ne $cap) {
      [IO.File]::WriteAllText('C:\Users\Don Verlaine\Documents\proxypower\sidecar\maxc_cap.json', ('{"cap":' + $cap + ',"ts":"' + (Get-Date -Format s) + '"}'))
      Log ('CAP ' + $prev + ' -> ' + $cap + ' (freeGB=' + $freeGB + ')')
    }
  } catch { Log ('ERR ' + $_.Exception.Message) }
  Start-Sleep -Seconds 30
}
