using System;
using System.Globalization;
using System.IO;
using System.Text.RegularExpressions;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;
using System.Windows.Controls.Primitives;
using System.Diagnostics;
using Path = System.IO.Path;
using System.Windows.Threading;

class BBApp {
  const string SC = @"C:\Users\Don Verlaine\Documents\proxypower\sidecar";
  static TextBlock counterT, goalT, rateT, firedT, engineT, tickT;
  static ProgressBar prog;
  static Ellipse dot;

  [STAThread]
  static void Main() {
    SetThreadExecutionState(0x80000001u);
    EnsureWriter();
    BuildAndRun();
  }

  [DllImport("kernel32.dll")]
  static extern uint SetThreadExecutionState(uint flags);

  static void EnsureWriter() {
    try {
      var fi = new FileInfo(Path.Combine(SC, "campaign_status.json"));
      bool stale = !fi.Exists || (DateTime.UtcNow - fi.LastWriteTimeUtc).TotalSeconds > 30;
      if (stale) {
        var psi = new ProcessStartInfo { FileName = "node", Arguments = "cloud_status.mjs", WorkingDirectory = SC, CreateNoWindow = true, UseShellExecute = false };
        Process.Start(psi);
      }
    } catch {}
  }

  static void BuildAndRun() {
    var w = new Window {
      Width = 430, Height = 380, WindowStyle = WindowStyle.None,
      AllowsTransparency = true, Background = Brushes.Transparent,
      Topmost = true, ShowInTaskbar = true, Title = "BIMMERBABY",
      WindowStartupLocation = WindowStartupLocation.Manual
    };
    w.Left = SystemParameters.WorkArea.Left + SystemParameters.WorkArea.Width - 470;
    w.Top = 60;

    var gold = new SolidColorBrush(Color.FromRgb(0xFF, 0xD7, 0x00));
    var dimW = new SolidColorBrush(Color.FromArgb(0x70, 0xFF, 0xFF, 0xFF));
    var border = new Border {
      CornerRadius = new CornerRadius(26),
      Background = new SolidColorBrush(Color.FromArgb(0xF2, 0x0d, 0x11, 0x17)),
      BorderBrush = new SolidColorBrush(Color.FromArgb(0x66, 0xFF, 0xD7, 0x00)),
      BorderThickness = new Thickness(1.5),
      Padding = new Thickness(26, 20, 26, 18)
    };
    border.MouseLeftButtonDown += (s, e) => { try { w.DragMove(); } catch {} };

    var root = new StackPanel();



    var top = new Grid();
    top.Children.Add(new TextBlock {
      Text = "BIMMERBABY  |  LIVE VIEWS", Foreground = new SolidColorBrush(Color.FromArgb(0x90, 0xFF, 0xFF, 0xFF)),
      FontSize = 15, FontWeight = FontWeights.SemiBold, VerticalAlignment = VerticalAlignment.Center,
      HorizontalAlignment = HorizontalAlignment.Left
    });
    var close = new Button {
      Content = "X", Width = 30, Height = 30, Background = Brushes.Transparent, Foreground = gold,
      BorderThickness = new Thickness(0), FontSize = 16, Cursor = Cursors.Hand,
      HorizontalAlignment = HorizontalAlignment.Right
    };
    close.Click += (s, e) => w.Close();
    top.Children.Add(close);

    counterT = new TextBlock {
      Text = "0", Foreground = gold, FontSize = 132, FontWeight = FontWeights.Bold,
      FontFamily = new FontFamily("Consolas"), HorizontalAlignment = HorizontalAlignment.Center,
      Margin = new Thickness(0, 2, 0, 0)
    };
    prog = new ProgressBar {
      Height = 16, Minimum = 0, Maximum = 95000,
      Background = new SolidColorBrush(Color.FromArgb(0x22, 0xFF, 0xFF, 0xFF)),
      BorderThickness = new Thickness(0), Foreground = gold, Margin = new Thickness(0, 6, 0, 12)
    };


    var ug = new UniformGrid { Columns = 3 };

    var col1 = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center };
    rateT = new TextBlock { Text = "0", Foreground = Brushes.White, FontSize = 30, FontWeight = FontWeights.Bold, FontFamily = new FontFamily("Consolas"), HorizontalAlignment = HorizontalAlignment.Center };
    col1.Children.Add(rateT);
    col1.Children.Add(new TextBlock { Text = "PER HOUR", Foreground = dimW, FontSize = 11, HorizontalAlignment = HorizontalAlignment.Center });

    var col2 = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center };
    firedT = new TextBlock { Text = "0", Foreground = Brushes.White, FontSize = 30, FontWeight = FontWeights.Bold, FontFamily = new FontFamily("Consolas"), HorizontalAlignment = HorizontalAlignment.Center };
    col2.Children.Add(firedT);
    col2.Children.Add(new TextBlock { Text = "FIRED", Foreground = dimW, FontSize = 11, HorizontalAlignment = HorizontalAlignment.Center });

    var col3 = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center };
    dot = new Ellipse { Width = 26, Height = 26, Fill = new SolidColorBrush(Color.FromRgb(0x22, 0xc5, 0x5e)), HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 4, 0, 2) };
    engineT = new TextBlock { Text = "ENGINE", Foreground = dimW, FontSize = 11, HorizontalAlignment = HorizontalAlignment.Center };
    col3.Children.Add(dot);
    col3.Children.Add(engineT);

    ug.Children.Add(col1); ug.Children.Add(col2); ug.Children.Add(col3);

    goalT = new TextBlock { Text = "GOAL 95,000", Foreground = new SolidColorBrush(Color.FromArgb(0x50, 0xFF, 0xFF, 0xFF)), FontSize = 12, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 10, 0, 0) };

    tickT = new TextBlock { Text = "LIVE", Foreground = new SolidColorBrush(Color.FromArgb(0x38, 0xFF, 0xD7, 0x00)), FontSize = 11, FontFamily = new FontFamily("Consolas"), HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 6, 0, 0) };

    root.Children.Add(top);
    root.Children.Add(counterT);
    root.Children.Add(prog);
    root.Children.Add(ug);
    root.Children.Add(goalT);
    root.Children.Add(tickT);
    border.Child = root;
    w.Content = border;

    var t = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
    t.Tick += (s, e) => Update();
    t.Start();
    w.Closed += (s, e) => t.Stop();
    w.ShowDialog();
  }

  static int Num(string s, string key) {
    var m = Regex.Match(s, "\"" + key + "\"\\s*:\\s*(-?[0-9.]+)");
    double d; return m.Success && double.TryParse(m.Groups[1].Value, NumberStyles.Any, CultureInfo.InvariantCulture, out d) ? (int)d : 0;
  }

  static int lastGood = 0;
  static void Update() {
    try {
      var txt = File.ReadAllText(Path.Combine(SC, "campaign_status.json"));
      int cnt = Num(txt, "counter");
      if (cnt > 0) lastGood = cnt; else cnt = lastGood;
      int fired = Num(txt, "fired"), rate = Num(txt, "rate");
      try {
        var ft = File.ReadAllText(Path.Combine(SC, "fleet_status.json"));
        var fts = Regex.Match(ft, "\"ts\"\\s*:\\s*\"([^\"]+)\"");
        DateTime fdt; bool fFresh = false;
        if (fts.Success && DateTime.TryParse(fts.Groups[1].Value, null, System.Globalization.DateTimeStyles.RoundtripKind, out fdt))
          fFresh = (DateTime.UtcNow - fdt.ToUniversalTime()).TotalMinutes < 30;
        if (fFresh) { int fs = Num(ft, "totalSessions"); if (fs > fired) fired = fs; if (rate == 0) rate = Num(ft, "rate"); }
      } catch {}
      counterT.Text = cnt.ToString("N0");
      prog.Value = Math.Min(cnt, 95000);
      rateT.Text = rate.ToString("N0");
      firedT.Text = fired.ToString("N0");
      goalT.Text = string.Format("GOAL 95,000  -  {0:P1}", Math.Min(cnt / 95000.0, 1.0));
      tickT.Text = "LIVE  " + DateTime.Now.ToString("h:mm:ss tt");
      try { File.WriteAllText(Path.Combine(SC, "gui_tick.txt"), DateTime.Now.ToString("o") + " counter=" + cnt + " fired=" + fired + " rate=" + rate + Environment.NewLine); } catch {}
      var mts = Regex.Match(txt, "\"ts\"\\s*:\\s*\"([^\"]+)\"");
      bool alive = false;
      DateTime dt;
      if (mts.Success && DateTime.TryParse(mts.Groups[1].Value, null, DateTimeStyles.RoundtripKind, out dt))
        alive = (DateTime.UtcNow - dt.ToUniversalTime()).TotalSeconds < 25;
      dot.Fill = new SolidColorBrush(alive ? Color.FromRgb(0x22, 0xc5, 0x5e) : Color.FromRgb(0xef, 0x44, 0x44));
      engineT.Text = alive ? "ENGINE LIVE" : "ENGINE DOWN";
    } catch {}
  }
}
