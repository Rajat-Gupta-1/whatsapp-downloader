using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using System.Threading;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Win32;

[assembly: System.Reflection.AssemblyTitle("Whatsapp downloader")]
[assembly: System.Reflection.AssemblyProduct("Whatsapp downloader")]

// The collector remains an ordinary user process, never an elevated service.
internal static class InboxLauncher {
    [STAThread]
    private static int Main(string[] arguments) {
        if (arguments.Length == 1 && arguments[0] == "--verify") return 0;
        bool demo = false, openBrowser = true, background = false, configureStartup = false;
        string program = AppDomain.CurrentDomain.BaseDirectory;
        if (arguments.Length == 1 && arguments[0] == "--remove-startup") {
            try {
                using (var key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", true)) {
                    string expected = "\"" + Path.Combine(program, "InboxLauncher.exe") + "\" --background";
                    if (key != null && String.Equals(key.GetValue("ClientInvoiceInbox") as string, expected, StringComparison.OrdinalIgnoreCase))
                        key.DeleteValue("ClientInvoiceInbox", false);
                }
                return 0;
            } catch { return 1; }
        }
        string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ClientInvoiceInbox");
        for (int index = 0; index < arguments.Length; index++) {
            if (arguments[index] == "--demo") demo = true;
            else if (arguments[index] == "--no-open") openBrowser = false;
            else if (arguments[index] == "--configure-startup") { configureStartup = true; openBrowser = false; background = true; }
            else if (arguments[index] == "--background") { openBrowser = false; background = true; }
            else if (arguments[index] == "--data-root" && index + 1 < arguments.Length) {
                try { data = Path.GetFullPath(arguments[++index]); }
                catch { return 2; }
                if (data.Contains("\"") || data == Path.GetPathRoot(data)) return 2;
            } else return 2;
        }
        string logs = Path.Combine(data, "startup-logs");
        string logPath = Path.Combine(logs, demo ? "demo.log" : "inbox.log");
        Mutex instance = null;
        bool ownsInstance = false;
        try {
            string identifier;
            using (var sha = SHA256.Create()) identifier = BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(data.ToUpperInvariant() + (demo ? "demo" : "normal")))).Replace("-", "");
            instance = new Mutex(true, @"Local\ClientInvoiceInbox-" + identifier, out ownsInstance);
            if (!ownsInstance && !configureStartup) {
                if (openBrowser) {
                    int port = 3210;
                    string settings = Path.Combine(data, "config.json");
                    if (File.Exists(settings)) {
                        var match = Regex.Match(File.ReadAllText(settings), "\"port\"\\s*:\\s*(\\d+)");
                        int configuredPort;
                        if (match.Success && Int32.TryParse(match.Groups[1].Value, out configuredPort) && configuredPort >= 1024 && configuredPort <= (demo ? 65534 : 65535)) port = configuredPort;
                    }
                    Process.Start("explorer.exe", "http://127.0.0.1:" + (port + (demo ? 1 : 0)));
                }
                return 0;
            }
            Directory.CreateDirectory(logs);
            // Two bounded generations; never accumulate an unlimited release log.
            if (File.Exists(logPath) && new FileInfo(logPath).Length >= 131072) {
                File.Copy(logPath, logPath + ".previous", true);
                File.Delete(logPath);
            }
            using (var log = new StreamWriter(logPath, true)) {
                log.AutoFlush = true;
                object writeLock = new object();
                long written = log.BaseStream.Length;
                DataReceivedEventHandler capture = (sender, item) => {
                    if (item.Data == null) return;
                    lock (writeLock) {
                        string line = item.Data.Length > 4096 ? item.Data.Substring(0, 4096) : item.Data;
                        int bytes = System.Text.Encoding.UTF8.GetByteCount(line + Environment.NewLine);
                        if (written + bytes > 262144) return;
                        log.WriteLine(line);
                        written += bytes;
                    }
                };
                using (var collector = new Process()) {
                    collector.StartInfo = new ProcessStartInfo {
                        FileName = Path.Combine(program, "runtime", "node.exe"),
                        Arguments = "\"" + Path.Combine(program, "src", "main.js") + "\" --data-root \"" + data.TrimEnd(Path.DirectorySeparatorChar) + "\"" + (demo ? " --demo" : "") + (openBrowser ? "" : " --no-open") + (configureStartup ? " --configure-startup" : background ? " --background" : ""),
                        WorkingDirectory = program,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true
                    };
                    collector.OutputDataReceived += capture;
                    collector.ErrorDataReceived += capture;
                    collector.Start();
                    collector.BeginOutputReadLine();
                    collector.BeginErrorReadLine();
                    collector.WaitForExit();
                    if (collector.ExitCode != 0) {
                        if (!background) MessageBox.Show("The inbox could not start or stopped unexpectedly. It may already be running. Open the existing panel, or review: " + logPath, "Whatsapp downloader", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                        return 1;
                    }
                }
            }
            return 0;
        } catch {
            if (!background) MessageBox.Show("The inbox could not start. Check that installation is complete and your Windows account can write to its own app-data folder. Startup log: " + logPath, "Whatsapp downloader", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        } finally {
            if (instance != null) {
                if (ownsInstance) instance.ReleaseMutex();
                instance.Dispose();
            }
        }
    }
}
