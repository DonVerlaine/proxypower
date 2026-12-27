$log = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\pingtest_counter.txt'
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
for ($i = 0; $i -lt 120; $i++) {
  $ts = (Get-Date).ToUniversalTime().ToString('HH:mm:ss')
  try {
    $html = & 'C:\Windows\System32\curl.exe' -s --max-time 20 -A $ua 'https://www.youtube.com/watch?v=eBkBodAO9a8'
    $m = [regex]::Match(($html -join ' '), '"viewCount":"(\d+)"')
    $vc = if ($m.Success) { $m.Groups[1].Value } else { '-1' }
    Add-Content $log ('{0} counter={1}' -f $ts, $vc)
  } catch { Add-Content $log ('{0} ERR {1}' -f $ts, $_.Exception.Message) }
  Start-Sleep -Seconds 30
}
