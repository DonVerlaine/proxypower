$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$log = Join-Path $sc 'sweep_log.txt'
function Log($m){ Add-Content -Path $log -Value ((Get-Date).ToString('HH:mm:ss') + ' ' + $m) }
function WaitUntil($h,$m){ while ($true) { $n = Get-Date; if (($n.Hour -gt $h) -or ($n.Hour -eq $h -and $n.Minute -ge $m)) { break }; Start-Sleep -Seconds 20 } }
function RunArm($cfgName,$tag,$maxc){
  $out = Join-Path $sc ($tag + '_out.txt')
  $err = Join-Path $sc ($tag + '_err.txt')
  $env:FLEET_CONFIG = Join-Path $sc $cfgName
  $env:MAXC = "$maxc"
  Log ("LAUNCH " + $tag + " cfg=" + $cfgName + " maxc=" + $maxc)
  $p = Start-Process -FilePath 'node.exe' -WorkingDirectory $sc -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err -ArgumentList 'fleet.mjs' -PassThru -Wait
  Log ("DONE " + $tag + " exit=" + $p.ExitCode)
}
# W1 22:58 MULTI (loops=3) - does IPRoyal count at scale, does multi-per-IP count
WaitUntil 22 58
RunArm 'config.iproyal_multi.json' 'w1_multi' 60
# W2 23:28 ANCHOR - anchor-paired sessions (co-watch signal)
WaitUntil 23 28
RunArm 'config.iproyal_anchor.json' 'w2_anchor' 60
# W3 23:58 LITE - 9-18s watchtimes, the cheap tier
WaitUntil 23 58
RunArm 'config.iproyal_lite.json' 'w3_lite' 80
# W4 00:28 WINNER LOOP: multi at max until 01:50
WaitUntil 0 28
while ($true) {
  $n = Get-Date
  if ($n.Hour -ge 2) { break }
  if ($n.Hour -eq 1 -and $n.Minute -ge 50) { break }
  $tag = 'w4_' + (Get-Date -Format 'HHmmss')
  RunArm 'config.iproyal_multi.json' $tag 90
  Start-Sleep -Seconds 30
}
Log 'SWEEP_COMPLETE'
