$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
while ($true) {
  Clear-Host
  Write-Host '===== PROXYPOWER LIVE CAMPAIGN =====' -ForegroundColor Cyan
  Write-Host ('time: ' + (Get-Date -Format 'HH:mm:ss') + '   (updates every 5s; close window anytime - engine keeps running)')
  Write-Host ''
  Write-Host '--- engine status (fired = views sent, verified = good proxies, counter = your video) ---'
  Get-Content "$sc\campaign_status.json" -Raw
  Write-Host '--- last events ---'
  Get-Content "$sc\orchestrator_log.txt" -Tail 12
  Start-Sleep -Seconds 5
}
