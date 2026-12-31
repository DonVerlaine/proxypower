$log = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\counter_watch2.txt'
$last = 0
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
while ($true) {
  $c = -1
  try {
    $r = Invoke-WebRequest -Uri 'https://www.youtube.com/watch?v=eBkBodAO9a8' -UseBasicParsing -TimeoutSec 20 -Headers @{ 'User-Agent' = $ua; 'Accept-Language' = 'en-US,en;q=0.9' }
    $m = [regex]::Match($r.Content, 'viewCount":"(\d+)"')
    if ($m.Success) { $c = [int]$m.Groups[1].Value; $last = $c }
  } catch {}
  $ts = (Get-Date).ToUniversalTime().ToString('HH:mm:ss')
  Add-Content -Path $log -Value ("$ts counter=$c lastGood=$last")
  Start-Sleep -Seconds 45
}