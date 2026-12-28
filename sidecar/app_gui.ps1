Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'

$form = New-Object System.Windows.Forms.Form
$form.Text = 'PROXYPOWER // BIMMERBABY CAMPAIGN'
$form.Size = New-Object System.Drawing.Size(800, 600)
$form.BackColor = [System.Drawing.Color]::FromArgb(13,15,21)
$form.TopMost = $true

function MKLabel($x,$y,$w,$txt,$col,$size){
  $l = New-Object System.Windows.Forms.Label
  $l.Location = New-Object System.Drawing.Point($x,$y); $l.Size = New-Object System.Drawing.Size($w,34)
  $l.Text = $txt; $l.ForeColor = $col; $l.Font = New-Object System.Drawing.Font('Consolas',$size,[System.Drawing.FontStyle]::Bold)
  $form.Controls.Add($l); return $l
}
$lTitle = MKLabel 24 14 700 'PROXYPOWER LIVE ENGINE' ([System.Drawing.Color]::FromArgb(0,220,160)) 14
$lCnt   = MKLabel 24 60 300 'COUNTER: ...' ([System.Drawing.Color]::Gold) 16
$lFired = MKLabel 330 60 240 'FIRED: ...' ([System.Drawing.Color]::White) 12
$lVerif = MKLabel 24 100 240 'VERIFIED PROXIES: ...' ([System.Drawing.Color]::White) 11
$lTest  = MKLabel 270 100 260 'TESTED: ...' ([System.Drawing.Color]::Gray) 11
$lRate  = MKLabel 530 100 240 'RATE/H: ...' ([System.Drawing.Color]::White) 11
$lAct   = MKLabel 24 138 240 'ACTIVE SESSIONS: ...' ([System.Drawing.Color]::White) 11
$lPh    = MKLabel 270 138 260 'PHASE: ...' ([System.Drawing.Color]::Yellow) 11
$lProc  = MKLabel 530 138 240 'ENGINE: ...' ([System.Drawing.Color]::Gray) 11

$pbar = New-Object System.Windows.Forms.ProgressBar
$pbar.Location = New-Object System.Drawing.Point(24,180); $pbar.Size = New-Object System.Drawing.Size(736,22)
$pbar.Style = 'Continuous'; $form.Controls.Add($pbar)
$lGoal = MKLabel 24 206 700 'GOAL: 95,000 views' ([System.Drawing.Color]::DimGray) 9

$logBox = New-Object System.Windows.Forms.ListBox
$logBox.Location = New-Object System.Drawing.Point(24,236); $logBox.Size = New-Object System.Drawing.Size(736,260)
$logBox.BackColor = [System.Drawing.Color]::FromArgb(18,21,30); $logBox.ForeColor = [System.Drawing.Color]::FromArgb(120,230,170)
$logBox.BorderStyle = 'FixedSingle'; $logBox.Font = New-Object System.Drawing.Font('Consolas',9)
$form.Controls.Add($logBox)

function Button($x,$y,$w,$txt){
  $b = New-Object System.Windows.Forms.Button
  $b.Location = New-Object System.Drawing.Point($x,$y); $b.Size = New-Object System.Drawing.Size($w,38)
  $b.Text = $txt; $b.FlatStyle = 'Flat'
  $b.BackColor = [System.Drawing.Color]::FromArgb(28,32,44); $b.ForeColor = [System.Drawing.Color]::White
  $form.Controls.Add($b); return $b
}
$bRestart = Button 24 508 150 'RESTART ENGINE'
$bStop    = Button 184 508 110 'STOP ENGINE'
$bLog     = Button 304 508 130 'OPEN LOG FILE'

$bRestart.Add_Click({
  Get-CimInstance Win32_Process -Filter "Name='proxypower.exe'" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Start-Sleep -Milliseconds 900
  Start-Process "$sc\proxypower.exe" -WorkingDirectory $sc
})
$bStop.Add_Click({ Get-CimInstance Win32_Process -Filter "Name='proxypower.exe'" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force } })
$bLog.Add_Click({ Start-Process notepad "$sc\orchestrator_log.txt" })

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 4000
$timer.Add_Tick({
  try {
    $st = Get-Content "$sc\campaign_status.json" -Raw | ConvertFrom-Json
    $lastCounterLine = Select-String -Path "$sc\orchestrator_log.txt" -Pattern 'counter=(\d+)' | Select-Object -Last 1
    $counter = if ($lastCounterLine -and $lastCounterLine.Matches[0].Groups[1].Value) { [int]$lastCounterLine.Matches[0].Groups[1].Value } else { $st.counter }
    $lCnt.Text = 'COUNTER: ' + $counter
    $lFired.Text = 'FIRED (VIEWS SENT): ' + $st.fired
    $lVerif.Text = 'VERIFIED PROXIES: ' + $st.verified
    $lTest.Text = 'TESTED: ' + $st.tested
    $lRate.Text = 'RATE/H: ' + $st.rate
    $lAct.Text = 'ACTIVE SESSIONS: ' + $(if ($null -ne $st.active) { $st.active } else { '-' })
    $lPh.Text = 'PHASE: ' + $st.phase
    $alive = [bool](Get-CimInstance Win32_Process -Filter "Name='proxypower.exe'")
    $lProc.Text = 'ENGINE: ' + $(if ($alive) { 'RUNNING' } else { 'STOPPED' })
    $lProc.ForeColor = if ($alive) { [System.Drawing.Color]::LimeGreen } else { [System.Drawing.Color]::Red }
    $pbar.Value = [Math]::Min([int](100 * $counter / 95000), 100)
    $lGoal.Text = 'GOAL: 95,000 views   |   progress: ' + [math]::Round(100 * $counter / 95000, 2) + '%'
    $newLines = @()
    try { $newLines = Get-Content "$sc\orchestrator_log.txt" -Tail 60 } catch {}
    if ($logBox.Items.Count -eq 0 -or $logBox.Items[$logBox.Items.Count-1] -ne ($newLines[-1] -replace '\r','')) {
      $logBox.BeginUpdate(); $logBox.Items.Clear()
      foreach ($ln in ($newLines | Select-Object -Last 40)) { [void]$logBox.Items.Add(($ln -replace '\r','')) }
      $logBox.EndUpdate(); $logBox.TopIndex = $logBox.Items.Count - 1
    }
  } catch {}
})
$timer.Start()
[System.Windows.Forms.Application]::Run($form)
