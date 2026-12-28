$sc = Split-Path -Parent $MyInvocation.MyCommand.Path
$deadline = Get-Date '2026-12-29 02:00'
$log = Join-Path $sc 'pace_log.txt'
function Log($m) { Add-Content $log ("{0} {1}" -f (Get-Date -Format 'HH:mm:ss'), $m) }
$lastOk = -1; $behindStreak = 0; $ramStreak = 0
Log ("PACE-GUARD START deadline=2AM required=95000")
while ($true) {
  try {
    $j = Get-Content (Join-Path $sc 'campaign_status.json') -Raw | ConvertFrom-Json
    $ok = [int]$j.ok; $cnt = [int]$j.counter
    $progress = [Math]::Max($ok, $cnt)
    $hoursLeft = ($deadline - (Get-Date)).TotalHours
    if ($hoursLeft -le 0) { Log ("DEADLINE-REACHED progress=" + $progress + " counter=" + $cnt); break }
    $required30 = [Math]::Max(1, [int](($($((95000 - $progress)) / $hoursLeft)) / 2))
    $pace = 0; if ($lastOk -ge 0) { $pace = $ok - $lastOk; if ($pace -lt 0) { $pace = 0 } }
    $lastOk = $ok
    if ($pace -ge $required30) { $behindStreak = 0; $verdict = 'ON_PACE' } else { $behindStreak++; $verdict = 'BEHIND(' + $behindStreak + ')' }
    Log ("ok=" + $ok + " counter=" + $cnt + " pace30=" + $pace + " need30=" + $required30 + " hoursLeft=" + [math]::Round($hoursLeft,1) + " verdict=" + $verdict)
    if ($behindStreak -ge 2) {
      $f = Join-Path $sc 'orchestrator.mjs'
      $s = [IO.File]::ReadAllText($f)
      $m = [regex]::Match($s, 'SESS_PER_PROXY = (\d+)')
      $cur = [int]$m.Groups[1].Value; $nw = $cur + 2
      [IO.File]::WriteAllText($f, $s.Replace($m.Value, 'SESS_PER_PROXY = ' + $nw))
      Log ("ESCALATE SESS_PER_PROXY " + $cur + "->" + $nw + " restarting engine")
      Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*orchestrator.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -EA SilentlyContinue }
      Start-Sleep -Seconds 3
      Start-Process -FilePath 'node.exe' -ArgumentList 'orchestrator.mjs' -WorkingDirectory $sc -WindowStyle Hidden
      $lastOk = -1; $behindStreak = 0
    }
    $os = Get-CimInstance Win32_OperatingSystem
    $freeGB = [math]::Round($os.FreePhysicalMemory/1MB,2)
    if ($freeGB -lt 0.25) { $ramStreak++ } else { $ramStreak = 0 }
    if ($ramStreak -ge 2) {
      $f2 = Join-Path $sc 'orchestrator.mjs'
      $s2 = [IO.File]::ReadAllText($f2)
      $m2 = [regex]::Match($s2, 'FIRE_CONC = (\d+)')
      $curC = [int]$m2.Groups[1].Value
      if ($curC -gt 360) {
        $newC = [Math]::Max(360, $curC - 40)
        $projH = $newC * 24
        if ($projH -ge ($required30 * 2)) {
          [IO.File]::WriteAllText($f2, $s2.Replace($m2.Value, 'FIRE_CONC = ' + $newC))
          Log ("RAM-THROTTLE free=" + $freeGB + "GB FIRE_CONC " + $curC + "->" + $newC + " proj/h=" + $projH + " need/h=" + ($required30 * 2) + " restarting engine")
          Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*orchestrator.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -EA SilentlyContinue }
          Start-Sleep -Seconds 3
          Start-Process -FilePath 'node.exe' -ArgumentList 'orchestrator.mjs' -WorkingDirectory $sc -WindowStyle Hidden
          $lastOk = -1; $ramStreak = 0
        } else {
          Log ("RAM-HELD free=" + $freeGB + "GB throttling would drop pace proj/h=" + $projH + " need/h=" + ($required30 * 2))
          $ramStreak = 0
        }
      }
    }
  } catch { Log ("ERR " + $_.Exception.Message) }
  Start-Sleep -Seconds 1800
}
