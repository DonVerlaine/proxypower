Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms, System.Drawing
$sc = Split-Path -Parent $MyInvocation.MyCommand.Path
$statusFile = Join-Path $sc 'campaign_status.json'
[void][System.Reflection.Assembly]::GetExecutingAssembly()
$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Width="430" Height="380" WindowStyle="None" AllowsTransparency="True"
        Background="Transparent" Topmost="True" ShowInTaskbar="True">
  <Border x:Name="Root" CornerRadius="26" Background="#F20d1117" BorderBrush="#66FFD700" BorderThickness="1.5" Padding="26,20,26,18">
    <StackPanel>
      <Grid>
        <TextBlock Text="BIMMERBABY &#9650; LIVE VIEWS" Foreground="#90FFFFFF" FontSize="15" FontWeight="SemiBold" HorizontalAlignment="Left" VerticalAlignment="Center"/>
        <Button x:Name="CloseBtn" Content="&#10005;" Width="30" Height="30" HorizontalAlignment="Right" Background="Transparent" Foreground="#FFD700" BorderThickness="0" FontSize="16" Cursor="Hand"/>
      </Grid>
      <TextBlock x:Name="Counter" Text="0" Foreground="#FFD700" FontSize="132" FontWeight="Bold" FontFamily="Consolas" HorizontalAlignment="Center" Margin="0,2,0,0"/>
      <ProgressBar x:Name="Prog" Height="16" Minimum="0" Maximum="95000" Background="#22FFFFFF" BorderThickness="0" Foreground="#FFD700" Margin="0,6,0,12"/>
      <UniformGrid Columns="3">
        <StackPanel HorizontalAlignment="Center">
          <TextBlock x:Name="Rate" Text="0" Foreground="#FFFFFF" FontSize="30" FontWeight="Bold" FontFamily="Consolas" HorizontalAlignment="Center"/>
          <TextBlock Text="PER HOUR" Foreground="#70FFFFFF" FontSize="11" HorizontalAlignment="Center"/>
        </StackPanel>
        <StackPanel HorizontalAlignment="Center">
          <TextBlock x:Name="Fired" Text="0" Foreground="#FFFFFF" FontSize="30" FontWeight="Bold" FontFamily="Consolas" HorizontalAlignment="Center"/>
          <TextBlock Text="FIRED" Foreground="#70FFFFFF" FontSize="11" HorizontalAlignment="Center"/>
        </StackPanel>
        <StackPanel HorizontalAlignment="Center">
          <Ellipse x:Name="Dot" Width="26" Height="26" Fill="#22c55e" HorizontalAlignment="Center" Margin="0,4,0,2"/>
          <TextBlock x:Name="Engine" Text="ENGINE" Foreground="#70FFFFFF" FontSize="11" HorizontalAlignment="Center"/>
        </StackPanel>
      </UniformGrid>
      <TextBlock x:Name="Goal" Text="GOAL 95,000" Foreground="#50FFFFFF" FontSize="12" HorizontalAlignment="Center" Margin="0,10,0,0"/>
    </StackPanel>
  </Border>
</Window>
'@
$w = [Windows.Markup.XamlReader]::Parse($xaml)
$screen = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$w.Left = $screen.Width - 470; $w.Top = 60
$c = $w.FindName('Counter'); $p = $w.FindName('Prog'); $r = $w.FindName('Rate'); $f = $w.FindName('Fired'); $d = $w.FindName('Dot'); $e = $w.FindName('Engine'); $g = $w.FindName('Goal')
$w.FindName('Root').Add_MouseLeftButtonDown({ try { $w.DragMove() } catch {} })
$w.FindName('CloseBtn').Add_Click({ $w.Close() })
$w.Add_MouseRightButtonDown({ $w.Close() })
$timer = New-Object Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromSeconds(2)
$timer.Add_Tick({
  try {
    $j = Get-Content $statusFile -Raw -EA SilentlyContinue | ConvertFrom-Json
    if ($j) {
      $cnt = [int]$j.counter; if ($cnt -lt 0) { $cnt = 0 }
      $c.Text = ('{0:N0}' -f $cnt)
      $p.Value = [Math]::Min($cnt, 95000)
      $r.Text = ('{0:N0}' -f [double]$j.rate)
      $f.Text = ('{0:N0}' -f [int]$j.fired)
      $g.Text = ('GOAL 95,000  -  {0:P1}' -f ([Math]::Min($cnt / 95000.0, 1.0)))
      $age = ((Get-Date) - [datetime]::Parse($j.ts)).TotalSeconds
      if ($age -lt 25) { $d.Fill = '#22c55e'; $e.Text = 'ENGINE LIVE' } else { $d.Fill = '#ef4444'; $e.Text = 'ENGINE DOWN' }
    }
  } catch {}
})
$timer.Start()
$w.Add_Closed({ $timer.Stop() })
try { [void]$w.ShowDialog() } catch { $_.Exception.ToString() | Out-File (Join-Path $sc 'gui_v3_err.txt') }
