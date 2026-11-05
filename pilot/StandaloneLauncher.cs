using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using Microsoft.Win32;

internal static class StandaloneLauncher {
    [STAThread]
    private static int Main(string[] arguments) {
        string program = AppDomain.CurrentDomain.BaseDirectory;
        bool quiet = false;
        string option = "";
        if (arguments.Length > 1) return 2;
        if (arguments.Length == 1) {
            option = arguments[0];
            if (option != "--background" && option != "--configure-startup" && option != "--remove-startup" && option != "--verify") return 2;
            quiet = true;
        }
        if (option == "--remove-startup") {
            try {
                using (var key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", true)) {
                    string expected = "\"" + Path.Combine(program, "StandaloneLauncher.exe") + "\" --background";
                    if (key != null && String.Equals(key.GetValue("WhatsappDownloaderPilot") as string, expected, StringComparison.OrdinalIgnoreCase))
                        key.DeleteValue("WhatsappDownloaderPilot", false);
                }
                return 0;
            } catch { return 1; }
        }
        try {
            using (var launcher = new Process()) {
                launcher.StartInfo = new ProcessStartInfo {
                    FileName = Path.Combine(program, "runtime", "node.exe"),
                    Arguments = "\"" + Path.Combine(program, "pilot", "launch.js") + "\"" + (option.Length == 0 ? "" : " " + option),
                    WorkingDirectory = program,
                    UseShellExecute = false,
                    CreateNoWindow = true
                };
                launcher.Start();
                launcher.WaitForExit();
                if (launcher.ExitCode != 0 && !quiet)
                    MessageBox.Show("The desktop inbox could not open. Check that setup completed and Microsoft Edge WebView2 Runtime is installed.", "Whatsapp downloader Desktop pilot");
                return launcher.ExitCode;
            }
        } catch {
            if (!quiet) MessageBox.Show("The desktop inbox could not start. Run setup to repair the program files.", "Whatsapp downloader Desktop pilot");
            return 1;
        }
    }
}
