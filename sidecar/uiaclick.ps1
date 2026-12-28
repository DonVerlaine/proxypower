param([int]$X = 0, [int]$Y = 0)
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class W3 { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, int e); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); }'
$chrome = Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
[W3]::SetForegroundWindow($chrome.MainWindowHandle) | Out-Null
Start-Sleep -Milliseconds 500
$cx = [System.Windows.Forms.Cursor]::Position.X; $cy = [System.Windows.Forms.Cursor]::Position.Y
$steps = 14
for ($s = 1; $s -le $steps; $s++) {
  $nx = [int]($cx + ($X - $cx) * $s / $steps); $ny = [int]($cy + ($Y - $cy) * $s / $steps)
  [W3]::SetCursorPos($nx, $ny) | Out-Null
  Start-Sleep -Milliseconds 25
}
Start-Sleep -Milliseconds 250
[W3]::mouse_event(2, 0, 0, 0, 0)
Start-Sleep -Milliseconds 90
[W3]::mouse_event(4, 0, 0, 0, 0)
Write-Output ('clicked ' + $X + ',' + $Y)
