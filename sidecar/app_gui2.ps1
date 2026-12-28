Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$sc = 'C:\Users\Don Verlaine\Documents\proxypower\sidecar'
$form = New-Object System.Windows.Forms.Form
$form.Text = ''
$form.Size = New-Object System.Drawing.Size(720, 460)
$form.StartPosition = 'CenterScreen'
$form.BackColor = [System.Drawing.Color]::FromArgb(12, 14, 20)
$form.FormBorderStyle = 'None'
$form.TopMost = $true
$x = New-Object System.Windows.Forms.Label
$x.Location = New-Object System.Drawing.Point(690, 8); $x.Size = New-Object System.Drawing.Size(22, 22)
$x.Text = [char]215; $x.ForeColor = [System.Drawing.Color]::Gray
$x.Font = New-Object System.Drawing.Font('Segoe UI', 12); $x.Cursor = 'Hand'
$x.Add_Click({ $form.Close() }); $form.Controls.Add($x)
$t = New-Object System.Windows.Forms.Label
$t.Location = New-Object System.Drawing.Point(24, 12); $t.Size = New-Object System.Drawing.Size(300, 24)
$t.Text = 'P R O X Y P O W E R'; $t.ForeColor = [System.Drawing.Color]::FromArgb(0, 200, 160)
$t.Font = New-Object System.Drawing.Font('Consolas', 11, [System.Drawing.FontStyle]::Bold)
$form.Controls.Add($t)
$cNum = New-Object System.Windows.Forms.Label
$cNum.Location = New-Object System.Drawing.Point(0, 48); $cNum.Size = New-Object System.Drawing.Size(720, 72)
$cNum.Text = '---'; $cNum.ForeColor = [System.Drawing.Color]::Gold
$cNum.Font = New-Object System.Drawing.Font('Consolas', 42, [System.Drawing.FontStyle]::Bold)
$cNum.TextAlign = 'MiddleCenter'; $form.Controls.Add($cNum)
$cLbl = New-Object System.Windows.Forms.Label
$cLbl.Location = New-Object System.Drawing.Point(0, 118); $cLbl.Size = New-Object System.Drawing.Size(720, 20)
$cLbl.Text = 'V I E W S'; $cLbl.ForeColor = [System.Drawing.Color]::DimGray
$cLbl.Font = New-Object System.Drawing.Font('Consolas', 8); $cLbl.TextAlign = 'MiddleCenter'
$form.Controls.Add($cLbl)
$pb = New-Object System.Windows.Forms.ProgressBar
$pb.Location = New-Object System.Drawing.Point(60, 148); $pb.Size = New-Object System.Drawing.Size(600, 8)
$pb.Style = 'Continuous'; $form.Controls.Add($pb)
$pct = New-Object System.Windows.Forms.Label
$pct.Location = New-Object System.Drawing.Point(0, 158); $pct.Size = New-Object System.Drawing.Size(720, 16)
$pct.Text = '0% of 95,000'; $pct.ForeColor = [System.Drawing.Color]::DimGray
$pct.Font = New-Object System.Drawing.Font('Consolas', 8); $pct.TextAlign = 'MiddleCenter'
$form.Controls.Add($pct)
function Card($x, $lbl, $col) {
  $p = New-Object System.Windows.Forms.Panel
  $p.Location = New-Object System.Drawing.Point($x, 190); $p.Size = New-Object System.Drawing.Size(210, 72)
  $p.BackColor = [System.Drawing.Color]::FromArgb(20, 24, 34); $form.Controls.Add($p)
  $v = New-Object System.Windows.Forms.Label
  $v.Location = New-Object System.Drawing.Point(0, 8); $v.Size = New-Object System.Drawing.Size(210, 30)
  $v.Text = '---'; $v.ForeColor = $col; $v.Font = New-Object System.Drawing.Font('Consolas', 16, [System.Drawing.FontStyle]::Bold)
  $v.TextAlign = 'MiddleCenter'; $p.Controls.Add($v)
  $c = New-Object System.Windows.Forms.Label
  $c.Location = New-Object System.Drawing.Point(0, 42); $c.Size = New-Object System.Drawing.Size(210, 18)
  $c.Text = $lbl; $c.ForeColor = [System.Drawing.Color]::DimGray
  $c.Font = New-Object System.Drawing.Font('Consolas', 7); $c.TextAlign = 'MiddleCenter'; $p.Controls.Add($c)
  return $v
}
$vFired = Card 18 'VIEWS FIRED' ([System.Drawing.Color]::White)
$vOk = Card 240 'ACCEPTED 204' ([System.Drawing.Color]::FromArgb(0, 220, 160))
$vRate = Card 462 'RATE / HOUR' ([System.Drawing.Color]::Gold)
$eDot = New-Object System.Windows.Forms.Label
$eDot.Location = New-Object System.Drawing.Point(24, 274); $eDot.Size = New-Object System.Drawing.Size(14, 14)
$eDot.Text = [char]0x25CF; $eDot.ForeColor = [System.Drawing.Color]::LimeGreen
$eDot.Font = New-Object System.Drawing.Font('Consolas', 10, [System.Drawing.FontStyle]::Bold); $form.Controls.Add($eDot)
$eTxt = New-Object System.Windows.Forms.Label
$eTxt.Location = New-Object System.Drawing.Point(40, 274); $eTxt.Size = New-Object System.Drawing.Size(300, 18)
$eTxt.Text = 'ENGINE RUNNING'; $eTxt.ForeColor = [System.Drawing.Color]::LimeGreen
$eTxt.Font = New-Object System.Drawing.Font('Consolas', 9); $form.Controls.Add($eTxt)
$logBox = New-Object System.Windows.Forms.ListBox
$logBox.Location = New-Object System.Drawing.Point(24, 302); $logBox.Size = New-Object System.Drawing.Size(672, 110)
$logBox.BackColor = [System.Drawing.Color]::FromArgb(16, 18, 28); $logBox.ForeColor = [System.Drawing.Color]::FromArgb(100, 220, 170)
$logBox.BorderStyle = 'None'; $logBox.Font = New-Object System.Drawing.Font('Consolas', 8); $form.Controls.Add($logBox)
