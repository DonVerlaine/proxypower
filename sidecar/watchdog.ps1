$sc = Split-Path -Parent $MyInvocation.MyCommand.Path
$log = Join-Path $sc 'watchdog_log.txt'
function Log($m) { Add-Content $log ("{0} {1}" -f (Get-Date -Format 'HH:mm:ss'), $m) }
Log 'WATCHDOG START'
while ($true) {
  try {
    $st = Get-Item (Join-Path $sc 'campaign_status.json') -EA Stop
    $age = [int]((Get-Date).ToUniversalTime() - $st.LastWriteTimeUtc).TotalSeconds
    if ($age -gt 90) {
      Log ('STALE ' + $age + 's - restarting engine')
      Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*orchestrator.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -EA SilentlyContinue }
      Start-Sleep -Seconds 2
      Start-Process -FilePath 'node.exe' -ArgumentList 'orchestrator.mjs' -WorkingDirectory $sc -WindowStyle Hidden
      Log 'ENGINE REVIVED'
    }
  } catch { Log ('ERR ' + $_.Exception.Message) }
  Start-Sleep -Seconds 30
}
