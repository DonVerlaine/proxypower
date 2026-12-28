$ErrorActionPreference = 'Continue'
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class P { [DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint flags); }'
[P]::SetThreadExecutionState(2147483649) | Out-Null
Add-Content 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\orchestrator_log.txt' ('AWAKE-LOCK HELD ' + (Get-Date).ToUniversalTime().ToString('s'))
while ($true) { Start-Sleep -Seconds 300 }
