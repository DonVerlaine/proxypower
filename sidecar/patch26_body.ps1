$f = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\shared_ping_test.mjs'
$s = [IO.File]::ReadAllText($f)
$old = '  return { status };'
$new = "  let body = '';" + [Environment]::NewLine + "  try { body = fs.readFileSync(out, 'utf8'); } catch (e2) {}" + [Environment]::NewLine + "  try { fs.unlinkSync(out); } catch (e3) {}" + [Environment]::NewLine + "  return { status, body };"
$s = $s.Replace($old, $new)
[IO.File]::WriteAllText($f, $s)
Write-Output 'BODY RETURN PATCHED'
