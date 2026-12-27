$hdr = @{ Authorization = 'Bearer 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'; Accept = 'application/vnd.github+json'; 'User-Agent' = 'donverlaine-fleet' }
$log = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\batch1_monitor.txt'
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
for ($i = 0; $i -lt 60; $i++) {
  $ts = (Get-Date).ToUniversalTime().ToString('HH:mm:ss')
  try {
    $r = Invoke-RestMethod -Uri 'https://api.github.com/repos/DonVerlaine/proxypower/actions/runs/52139693758' -Headers $hdr
    $html = Invoke-WebRequest -Uri 'https://www.youtube.com/watch?v=eBkBodAO9a8' -UseBasicParsing -Headers @{ 'User-Agent' = $ua } -TimeoutSec 20
    $vc = [regex]::Match($html.Content, '"viewCount":"(\d+)"').Groups[1].Value
    Add-Content $log ('{0} run={1} concl={2} counter={3}' -f $ts, $r.status, $r.conclusion, $vc)
    if ($r.status -eq 'completed') { Add-Content $log 'RUN_COMPLETED'; break }
  } catch { Add-Content $log ('{0} ERR {1}' -f $ts, $_.Exception.Message) }
  Start-Sleep -Seconds 20
}
