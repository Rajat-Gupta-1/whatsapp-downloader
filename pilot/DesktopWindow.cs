using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class DesktopWindow {
    [STAThread]
    private static int Main(string[] arguments) {
        if (arguments.Length == 1 && arguments[0] == "--check-runtime") {
            try {
                return String.IsNullOrEmpty(CoreWebView2Environment.GetAvailableBrowserVersionString()) ? 1 : 0;
            } catch { return 1; }
        }
        if (arguments.Length < 1 || arguments.Length > 2) return 2;
        bool verify = arguments.Length == 2 && arguments[1] == "--verify";
        if (arguments.Length == 2 && !verify) return 2;
        const string origin = "http://127.0.0.1:3220/";
        int result = 1;
        Application.EnableVisualStyles();
        using (var window = new Form())
        using (var dashboard = new WebView2())
        using (var timeout = new Timer()) {
            window.Text = "Whatsapp downloader · Desktop pilot";
            window.Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            window.Width = 1160;
            window.Height = 820;
            window.StartPosition = FormStartPosition.CenterScreen;
            if (verify) { window.ShowInTaskbar = false; window.Opacity = 0; }
            dashboard.Dock = DockStyle.Fill;
            window.Controls.Add(dashboard);
            timeout.Interval = 30000;
            timeout.Tick += (sender, item) => {
                if (!verify) MessageBox.Show("The desktop dashboard did not load.", window.Text);
                window.Close();
            };
            window.Shown += async (sender, item) => {
                timeout.Start();
                try {
                    var environment = await CoreWebView2Environment.CreateAsync(null, Path.GetFullPath(arguments[0]));
                    if (window.IsDisposed) return;
                    await dashboard.EnsureCoreWebView2Async(environment);
                    if (window.IsDisposed) return;
                    var core = dashboard.CoreWebView2;
                    core.Settings.AreDevToolsEnabled = false;
                    core.Settings.AreDefaultContextMenusEnabled = false;
                    core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                    core.Settings.IsWebMessageEnabled = false;
                    core.Settings.AreHostObjectsAllowed = false;
                    core.Settings.IsPasswordAutosaveEnabled = false;
                    core.Settings.IsGeneralAutofillEnabled = false;
                    core.NavigationStarting += (source, navigation) => {
                        Uri uri;
                        navigation.Cancel = !Uri.TryCreate(navigation.Uri, UriKind.Absolute, out uri) ||
                            !String.Equals(uri.GetLeftPart(UriPartial.Authority) + "/", origin, StringComparison.Ordinal) ||
                            uri.UserInfo.Length != 0;
                    };
                    core.FrameNavigationStarting += (source, navigation) => navigation.Cancel = true;
                    core.NewWindowRequested += (source, request) => request.Handled = true;
                    core.PermissionRequested += (source, request) => request.State = CoreWebView2PermissionState.Deny;
                    core.DownloadStarting += (source, request) => request.Cancel = true;
                    core.NavigationCompleted += async (source, navigation) => {
                        if (!navigation.IsSuccess) return;
                        if (verify) {
                            try {
                                var title = await core.ExecuteScriptAsync("document.title");
                                result = title.IndexOf("Whatsapp downloader", StringComparison.OrdinalIgnoreCase) >= 0 ? 0 : 1;
                            } catch { result = 1; }
                            window.Close();
                        } else { result = 0; timeout.Stop(); }
                    };
                    core.Navigate(origin);
                } catch {
                    if (!verify && !window.IsDisposed)
                        MessageBox.Show("Could not open the dashboard. Check that Microsoft Edge WebView2 Runtime is installed.", window.Text);
                    if (!window.IsDisposed) window.Close();
                }
            };
            Application.Run(window);
        }
        return result;
    }
}
