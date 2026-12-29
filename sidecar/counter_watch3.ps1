$log = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\counter_watch3.txt'
while ($true) {
  $c = node 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\read_counter.mjs' 2>$null
  Add-Content -Path $log -Value ((Get-Date).ToString('HH:mm:ss') + ' ' + $c)
  Start-Sleep -Seconds 40
}
