$f = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\orchestrator.mjs'
$s = [IO.File]::ReadAllText($f)
if ($s.Contains("$([char]13)$([char]10)")) { $nl = "$([char]13)$([char]10)" } else { $nl = "$([char]10)" }
$s = $s.Replace('VERIFY_CONC = 80', 'VERIFY_CONC = 110')
$s = $s.Replace('signal: AbortSignal.timeout(tmo || 11000)', 'signal: AbortSignal.timeout(tmo || 8000)')
$anchor = 'S.phase = stopFiring ? ' + "'draining'" + ' : ' + "'firing'" + ';'
$s = $s.Replace($anchor, $anchor + $nl + '    if (++saveTick % 20 === 0) { try { fs.writeFileSync(path.join(SC, ' + "'burned.json'" + '), JSON.stringify([...burned])); } catch (e) {} }')
$s = $s.Replace('let lastCounterLog = 0, counter = -1, confirms = 0, confirmStart = 0;', 'let lastCounterLog = 0, counter = -1, confirms = 0, confirmStart = 0; let saveTick = 0;')
[IO.File]::WriteAllText($f, $s)
Write-Output ('patch23: conc=' + ($s.Contains('VERIFY_CONC = 110')) + ' tmo8=' + ($s.Contains('tmo || 8000')) + ' save=' + ($s.Contains('saveTick % 20')))
