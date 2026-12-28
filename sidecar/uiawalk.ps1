Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Windows.Forms,System.Drawing
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class W { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, int e); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd); }'
$chrome = Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if (-not $chrome) { Write-Output 'NO-CHROME-WINDOW'; exit 1 }
[W]::ShowWindow($chrome.MainWindowHandle, 3) | Out-Null
[W]::SetForegroundWindow($chrome.MainWindowHandle) | Out-Null
Start-Sleep -Milliseconds 800
$root = [System.Windows.Automation.AutomationElement]::FromHandle($chrome.MainWindowHandle)
Write-Output ('WINDOW: ' + $root.Current.Name)
$cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)
$items = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
Write-Output ('BUTTONS: ' + $items.Count)
$i = 0
foreach ($it in $items) { $nm = $it.Current.Name; if ($nm -and $nm.Trim().Length -gt 0) { $cp = $null; if ($it.TryGetClickablePoint([ref]$cp)) { Write-Output ('BTN[' + $i + '] ' + $nm + ' @ ' + [int]$cp.X + ',' + [int]$cp.Y) } }; $i++ }
$cond2 = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Hyperlink)
$links = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond2)
Write-Output ('LINKS: ' + $links.Count)
$j = 0
foreach ($it in $links) { $nm = $it.Current.Name; if ($nm -and $nm.Trim().Length -gt 2 -and $j -lt 30) { $cp = $null; if ($it.TryGetClickablePoint([ref]$cp)) { Write-Output ('LNK[' + $j + '] ' + $nm.Substring(0, [Math]::Min(50, $nm.Length)) + ' @ ' + [int]$cp.X + ',' + [int]$cp.Y) } }; $j++ }
