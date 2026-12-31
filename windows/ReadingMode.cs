// Reading Mode for Windows: one window that shows the offline Reading Mode page.
// Lessons, audio and comments live in %LOCALAPPDATA%\ReadingMode. The page itself does the syncing.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Reading Mode")]
[assembly: AssemblyProduct("Reading Mode")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Program {
    public static readonly string Data = Environment.GetEnvironmentVariable("READING_MODE_DATA")
        ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ReadingMode");
    public static readonly bool Test = Environment.GetEnvironmentVariable("READING_MODE_DATA") != null;

    [STAThread]
    static void Main() {
        AppDomain.CurrentDomain.AssemblyResolve += delegate(object s, ResolveEventArgs e) {
            byte[] b = Res(new AssemblyName(e.Name).Name + ".dll");
            return b == null ? null : Assembly.Load(b);
        };
        string id = "ReadingMode-" + (uint)Data.ToLowerInvariant().GetHashCode();
        bool first;
        using (Mutex m = new Mutex(true, id, out first))
        using (EventWaitHandle wake = new EventWaitHandle(false, EventResetMode.AutoReset, id + "-show")) {
            if (!first) { wake.Set(); return; } // already open: bring that window forward
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try { Run(wake); }
            catch (Exception x) { MessageBox.Show(x.Message, "Reading Mode", MessageBoxButtons.OK, MessageBoxIcon.Error); }
        }
    }
    static void Run(EventWaitHandle wake) { Application.Run(new Main(wake)); }

    public static byte[] Res(string name) {
        using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) {
            if (s == null) return null;
            byte[] b = new byte[s.Length]; int n = 0;
            while (n < b.Length) n += s.Read(b, n, b.Length - n);
            return b;
        }
    }
}

class Main : Form {
    new const string Site = "https://alimuqaddasm.github.io/reading-mode-trial/";
    readonly WebView2 view = new WebView2();
    readonly Label note = new Label();
    readonly System.Windows.Forms.Timer again = new System.Windows.Forms.Timer();
    readonly string place = Path.Combine(Program.Data, "window.txt");
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    protected override bool ShowWithoutActivation { get { return Program.Test; } }

    public Main(EventWaitHandle wake) {
        Text = "Reading Mode";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(0xee, 0xf0, 0xec);
        AutoScaleMode = AutoScaleMode.Dpi;
        MinimumSize = new Size(420, 400);
        Directory.CreateDirectory(Program.Data);
        Place();
        note.Dock = DockStyle.Fill; note.TextAlign = ContentAlignment.MiddleCenter;
        note.Font = new Font("Segoe UI", 13f); note.Text = "Opening…";
        view.Dock = DockStyle.Fill; view.Visible = false;
        Controls.Add(view); Controls.Add(note);
        again.Interval = 5000;
        again.Tick += delegate { again.Stop(); view.CoreWebView2.Navigate(Site); };
        Load += delegate { Start(); };
        FormClosing += delegate { SavePlace(); };
        ThreadPool.RegisterWaitForSingleObject(wake, delegate {
            try { BeginInvoke((Action)delegate { if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); SetForegroundWindow(Handle); }); }
            catch (InvalidOperationException) { }
        }, null, -1, false);
    }

    async void Start() {
        try {
            string lib = Path.Combine(Program.Data, "lib"); Directory.CreateDirectory(lib);
            string dll = Path.Combine(lib, "WebView2Loader.dll"); byte[] b = Program.Res("WebView2Loader.dll");
            if (!File.Exists(dll) || new FileInfo(dll).Length != b.Length) File.WriteAllBytes(dll, b);
            CoreWebView2Environment.SetLoaderDllFolderPath(lib);
            CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Data, "data"), new CoreWebView2EnvironmentOptions());
            await view.EnsureCoreWebView2Async(env);
        } catch (Exception x) { note.Text = "Reading Mode could not start.\n\n" + x.Message; return; }
        CoreWebView2 w = view.CoreWebView2;
        w.Settings.IsStatusBarEnabled = false;
        w.Settings.IsPasswordAutosaveEnabled = false;
        w.Settings.IsGeneralAutofillEnabled = false;
        w.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; Outside(e.Uri); };
        w.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs e) {
            if (!e.Uri.StartsWith(Site, StringComparison.OrdinalIgnoreCase)) { e.Cancel = true; Outside(e.Uri); }
        };
        w.NavigationCompleted += delegate(object s, CoreWebView2NavigationCompletedEventArgs e) {
            if (e.WebErrorStatus == CoreWebView2WebErrorStatus.OperationCanceled) return;
            view.Visible = e.IsSuccess;
            if (e.IsSuccess) { view.Focus(); Keep(w); return; }
            note.Text = "Reading Mode needs the internet the first time it opens.\nIt will carry on by itself once you are online.";
            again.Start();
        };
        w.ProcessFailed += delegate(object s, CoreWebView2ProcessFailedEventArgs e) {
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) view.Reload();
            else if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) { note.Text = "Reading Mode stopped. Please close it and open it again."; view.Visible = false; }
        };
        w.Navigate(Site);
    }

    // Marks the saved lessons and comments as "keep", so a nearly full disk cannot clear them.
    static async void Keep(CoreWebView2 w) {
        try {
            await w.CallDevToolsProtocolMethodAsync("Browser.setPermission", "{\"permission\":{\"name\":\"persistent-storage\"},\"setting\":\"granted\",\"origin\":\"https://alimuqaddasm.github.io\"}");
            await w.ExecuteScriptAsync("navigator.storage.persist()");
        } catch (Exception) { }
    }

    static void Outside(string u) { // links to other sites open in the normal browser
        if (u.StartsWith("https://") || u.StartsWith("http://")) try { Process.Start(u); } catch (Exception) { }
    }
    void Place() {
        StartPosition = FormStartPosition.Manual;
        Rectangle a = Screen.PrimaryScreen.WorkingArea;
        Bounds = new Rectangle(a.X + a.Width / 12, a.Y + a.Height / 16, a.Width * 10 / 12, a.Height * 14 / 16);
        try {
            string[] p = File.ReadAllText(place).Split(' ');
            Rectangle r = new Rectangle(int.Parse(p[0]), int.Parse(p[1]), int.Parse(p[2]), int.Parse(p[3]));
            if (Screen.FromRectangle(r).WorkingArea.IntersectsWith(r)) Bounds = r;
            if (p[4] == "max") WindowState = FormWindowState.Maximized;
        } catch (Exception) { }
        if (Program.Test) { Location = new Point(-6000, 0); ShowInTaskbar = false; }
    }
    void SavePlace() {
        Rectangle r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
        try { File.WriteAllText(place, r.X + " " + r.Y + " " + r.Width + " " + r.Height + " " + (WindowState == FormWindowState.Maximized ? "max" : "normal")); } catch (Exception) { }
    }
}
