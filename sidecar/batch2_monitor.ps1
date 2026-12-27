$log = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\batch2_counter.txt'
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
for ($i = 0; $i -lt 100; $i++) {
  $ts = (Get-Date).ToUniversalTime().ToString('HH:mm:ss')
  $alive = Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*fleet.mjs*' }
  try {
    $html = Invoke-WebRequest -Uri 'https://www.youtube.com/watch?v=eBkBodAO9a8' -UseBasicParsing -Headers @{ 'User-Agent' = $ua } -TimeoutSec 20
    $vc = [regex]::Match($html.Content, '"viewCount":"(\d+)"').Groups[1].Value
    Add-Content $log ('{0} counter={1} fleet={2}' -f $ts, $vc, $(if ($alive) { 'alive' } else { 'done' }))
  } catch { Add-Content $log ('{0} ERR {1}' -f $ts, $_.Exception.Message) }
  Start-Sleep -Seconds 25
}
