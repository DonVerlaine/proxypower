$f = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\orchestrator.mjs'
$s = [IO.File]::ReadAllText($f)
$old = 'if (u > 0) { ctx = await fetchCtx(job.proxy); if (!ctx) break; }'
$new = 'if (u > 0) { }'
if ($s.Contains($old)) { $s = $s.Replace($old, $new); [IO.File]::WriteAllText($f, $s); Write-Output 'SHARED-BASE PATCH APPLIED' } else { Write-Output 'PATCH TARGET NOT FOUND' }
