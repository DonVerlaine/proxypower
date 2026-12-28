$log = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\pingverdict_counter.txt'
$curl = 'C:\Windows\System32\curl.exe'
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
for ($i = 0; $i -lt 200; $i++) {
  $ts = (Get-Date).ToUniversalTime().ToString('HH:mm:ss')
  try { $html = & $curl -s --max-time 20 -A $ua 'https://www.youtube.com/watch?v=eBkBodAO9a8'; $m = [regex]::Match(($html -join ' '), '"viewCount":"(\d+)"'); $vc = if ($m.Success) { $m.Groups[1].Value } else { '-1' }; Add-Content $log ('{0} counter={1}' -f $ts, $vc) } catch { Add-Content $log ('{0} ERR' -f $ts) }
  Start-Sleep -Seconds 30
}
