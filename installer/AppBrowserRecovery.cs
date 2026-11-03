using System;
using System.Diagnostics;
using System.IO;
using System.Management;
using System.Runtime.InteropServices;
using System.Text;

// Reclaim only an orphaned root browser for this app's exact private profile.
// Never delete profile files, close a live collector's browser, or target by name alone.
internal static class AppBrowserRecovery {
    [DllImport("shell32.dll", SetLastError=true)] static extern IntPtr CommandLineToArgvW([MarshalAs(UnmanagedType.LPWStr)] string line, out int count);
    [DllImport("kernel32.dll")] static extern IntPtr LocalFree(IntPtr memory);
    [DllImport("kernel32.dll", SetLastError=true)] static extern IntPtr OpenProcess(uint access, bool inherit, uint id);
    [DllImport("kernel32.dll", SetLastError=true)] static extern bool TerminateProcess(IntPtr process, uint code);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr process);

    static string Normalize(string value) { return Path.GetFullPath(value).TrimEnd('\\', '/'); }
    static bool ParentAlive(uint id, DateTime browserCreatedUtc) {
        try {
            using (var parent = Process.GetProcessById((int)id)) {
                // Windows can reuse the exited parent's PID. A process created
                // after this browser cannot be the parent that launched it.
                return !parent.HasExited && parent.StartTime.ToUniversalTime() <= browserCreatedUtc;
            }
        }
        catch (ArgumentException) { return false; }
        catch { return true; }
    }
    static DateTime BrowserCreatedUtc(ManagementBaseObject item) {
        return ManagementDateTimeConverter.ToDateTime((string)item["CreationDate"]).ToUniversalTime();
    }
    static bool Matches(ManagementBaseObject item, string profile) {
        if (item["CommandLine"] == null || item["ExecutablePath"] == null) return false;
        return MatchesCommand((string)item["CommandLine"], (string)item["ExecutablePath"], profile);
    }
    static bool MatchesCommand(string line, string executablePath, string profile) {
        string executable = Path.GetFileName(executablePath).ToLowerInvariant();
        if (executable != "msedge.exe" && executable != "chrome.exe") return false;
        int count; IntPtr arguments = CommandLineToArgvW(line, out count);
        if (arguments == IntPtr.Zero) return false;
        string actual = null;
        try {
            for (int index = 0; index < count; index++) {
                string argument = Marshal.PtrToStringUni(Marshal.ReadIntPtr(arguments, index * IntPtr.Size));
                if (argument.StartsWith("--type=", StringComparison.Ordinal)) return false;
                if (argument.StartsWith("--user-data-dir=", StringComparison.Ordinal)) actual = argument.Substring(16);
            }
        } finally { LocalFree(arguments); }
        return actual != null && String.Equals(Normalize(actual), profile, StringComparison.OrdinalIgnoreCase);
    }
    static int Main(string[] arguments) {
        if (arguments.Length == 1 && arguments[0] == "--verify-parent-policy") {
            using (var current = Process.GetCurrentProcess()) {
                DateTime created = current.StartTime.ToUniversalTime();
                if (!ParentAlive((uint)current.Id, created.AddSeconds(1)) ||
                    !ParentAlive((uint)current.Id, created) ||
                    ParentAlive((uint)current.Id, created.AddSeconds(-1))) return 1;
            }
            Console.WriteLine("ready"); return 0;
        }
        if (arguments.Length == 1 && arguments[0] == "--verify") {
            string profile = Normalize(@"C:\fixture\.local\session\session");
            string command = "msedge.exe \"--user-data-dir=" + profile + "\"";
            if (!MatchesCommand(command, @"C:\Browser\msedge.exe", profile) ||
                MatchesCommand(command + " --type=renderer", @"C:\Browser\msedge.exe", profile) ||
                MatchesCommand(command, @"C:\Other\unrelated.exe", profile) ||
                MatchesCommand(command, @"C:\Browser\msedge.exe", profile + "-other") ||
                MatchesCommand("chrome.exe --user-data-dir=C:\\Users\\Default\\Chrome", @"C:\Browser\chrome.exe", profile)) return 1;
            Console.WriteLine("ready"); return 0;
        }
        if (arguments.Length != 1) return 2;
        try {
            string profile = Normalize(Encoding.UTF8.GetString(Convert.FromBase64String(arguments[0])));
            string suffix = Path.DirectorySeparatorChar + "session" + Path.DirectorySeparatorChar + "session";
            string state = Path.GetFileName(Path.GetDirectoryName(Path.GetDirectoryName(profile)));
            if (!profile.EndsWith(suffix, StringComparison.OrdinalIgnoreCase) || (state != ".local" && state != ".demo")) return 2;
            int closed = 0, active = 0;
            if (Directory.Exists(profile)) using (var search = new ManagementObjectSearcher("SELECT ProcessId,ParentProcessId,Name,ExecutablePath,CommandLine,CreationDate FROM Win32_Process WHERE Name='msedge.exe' OR Name='chrome.exe'")) {
                foreach (ManagementObject item in search.Get()) using (item) {
                    if (!Matches(item, profile)) continue;
                    uint id = (uint)item["ProcessId"];
                    if (ParentAlive((uint)item["ParentProcessId"], BrowserCreatedUtc(item))) { active++; continue; }
                    // Hold the process handle before rechecking identity, preventing PID reuse
                    // from redirecting termination to an unrelated new process.
                    IntPtr handle = OpenProcess(0x1001, false, id);
                    if (handle == IntPtr.Zero) { active++; continue; }
                    try {
                        using (var current = new ManagementObject("Win32_Process.Handle='" + id + "'")) {
                            current.Get();
                            if (!Matches(current, profile) || !Object.Equals(current["CreationDate"], item["CreationDate"]) || ParentAlive((uint)current["ParentProcessId"], BrowserCreatedUtc(current))) { active++; continue; }
                            if (TerminateProcess(handle, 0)) {
                                try { using (var process = Process.GetProcessById((int)id)) process.WaitForExit(5000); } catch (ArgumentException) {}
                                closed++;
                            } else active++;
                        }
                    } finally { CloseHandle(handle); }
                }
            }
            Console.WriteLine("{\"closed\":" + closed + ",\"active\":" + active + "}");
            return 0;
        } catch { Console.Error.WriteLine("Private browser ownership could not be verified; no unverified process was closed."); return 1; }
    }
}
