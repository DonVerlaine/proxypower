$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
'DEBUG: script start' | Out-File "$sc\gui_debug.txt" -Encoding ascii
try {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Drawing
  'DEBUG: types loaded' | Out-File "$sc\gui_debug.txt" -Append -Encoding ascii
  $form = New-Object System.Windows.Forms.Form
  $form.Text = ''
  $form.Size = New-Object System.Drawing.Size(720, 460)
  $form.StartPosition = 'CenterScreen'
  $form.BackColor = [System.Drawing.Color]::FromArgb(12, 14, 20)
  $form.FormBorderStyle = 'None'
  $form.TopMost = $true
  'DEBUG: form created' | Out-File "$sc\gui_debug.txt" -Append -Encoding ascii
  $cNum = New-Object System.Windows.Forms.Label
  $cNum.Location = New-Object System.Drawing.Point(0, 48); $cNum.Size = New-Object System.Drawing.Size(720, 72)
  $cNum.Text = '79'; $cNum.ForeColor = [System.Drawing.Color]::Gold
  $cNum.Font = New-Object System.Drawing.Font('Consolas', 42, [System.Drawing.FontStyle]::Bold)
  $cNum.TextAlign = 'MiddleCenter'; $form.Controls.Add($cNum)
  'DEBUG: counter label added' | Out-File "$sc\gui_debug.txt" -Append -Encoding ascii
  $timer = New-Object System.Windows.Forms.Timer
  $timer.Interval = 3000
  $timer.Add_Tick({
    try {
      $logContent = Get-Content "$sc\orchestrator_log.txt" -Tail 3
      $m = [regex]::Match(($logContent | Out-String), 'counter=(\d+)')
      if ($m.Success) { $cNum.Text = $m.Groups[1].Value }
    } catch {}
  })
  $timer.Start()
  'DEBUG: timer started - about to Run' | Out-File "$sc\gui_debug.txt" -Append -Encoding ascii
  [System.Windows.Forms.Application]::Run($form)
  'DEBUG: form closed' | Out-File "$sc\gui_debug.txt" -Append -Encoding ascii
} catch {
  'DEBUG: CAUGHT ' + $_.Exception.Message | Out-File "$sc\gui_debug.txt" -Append -Encoding ascii
}
