$f = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\orchestrator.mjs'
$s = [IO.File]::ReadAllText($f)
if ($s.Contains("$([char]13)$([char]10)")) { $nl = "$([char]13)$([char]10)" } else { $nl = "$([char]10)" }
$s = $s.Replace("async function fetchCtx(proxy, tmo) {$nl", "async function fetchCtx(proxy, tmo) {$nl  try {$nl")
$s = $s.Replace("  return { pr, ytcfg, cookies };$nl}", "  return { pr, ytcfg, cookies };$nl  } catch (e) { return null; }$nl}")
$h1 = "process.on('unhandledRejection', e => { try { log('unhandledRejection ' + String(e).slice(0, 140)); } catch (e2) {} });"
$h2 = "process.on('uncaughtException', e => { try { log('uncaughtException ' + String(e).slice(0, 140)); } catch (e2) {} });"
$s = $s.Replace($nl + 'main();', $nl + $h1 + $nl + $h2 + $nl + 'main();')
[IO.File]::WriteAllText($f, $s)
Write-Output 'EDITS APPLIED'
