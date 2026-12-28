param([string]$Url = '')
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Windows.Forms,System.Drawing
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class W2 { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, int e); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd); }'
$chrome = Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $chrome) { Write-Output 'NO-CHROME'; exit 1 }
[W2]::ShowWindow($chrome.MainWindowHandle, 3) | Out-Null
[W2]::SetForegroundWindow($chrome.MainWindowHandle) | Out-Null
if ($Url) { & 'C:\Program Files\Google\Chrome\Application\chrome.exe' $Url; Start-Sleep -Seconds 9 }
Start-Sleep -Milliseconds 600
$root = [System.Windows.Automation.AutomationElement]::FromHandle($chrome.MainWindowHandle)
Write-Output ('WINDOW: ' + $root.Current.Name)
$cp = New-Object System.Windows.Point(0,0)
$all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
Write-Output ('ELEMENTS: ' + $all.Count)
foreach ($it in $all) {
  $ct = $it.Current.ControlType.ProgrammaticName
  $nm = $it.Current.Name
  if (-not $nm) { continue }
  if ($ct -notmatch 'Button|Hyperlink|TabItem|ListItem|Edit|ComboBox|Text') { continue }
  if ($it.TryGetClickablePoint([ref]$cp)) {
    if ($nm.Trim().Length -gt 1 -and $nm.Length -lt 90) { Write-Output ($ct.Replace('ControlType.','') + ' | ' + $nm + ' | ' + [int]$cp.X + ',' + [int]$cp.Y) }
  }
}
