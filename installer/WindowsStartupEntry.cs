using System;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Win32;

// Own current-user entry only. Fixture keys are restricted outside Windows Run.
internal static class WindowsStartupEntry {
    private static int Main(string[] arguments) {
        Console.OutputEncoding = new UTF8Encoding(false);
        if (arguments.Length < 1) return 2;
        string action = arguments[0];
        string subkey = @"Software\Microsoft\Windows\CurrentVersion\Run";
        string name = "ClientInvoiceInbox";
        string value = null;
        bool desktopPilot = false, fixture = false;
        for (int index = 1; index < arguments.Length; index++) {
            if (arguments[index] == "--fixture-key" && index + 1 < arguments.Length) {
                subkey = arguments[++index];
                if (!Regex.IsMatch(subkey, @"^Software\\ClientInvoiceInboxTests\\Startup-[a-fA-F0-9-]{36}$")) return 2;
                fixture = true;
            } else if (arguments[index] == "--desktop-pilot") {
                desktopPilot = true;
            } else if (arguments[index] == "--value" && index + 1 < arguments.Length) {
                try { value = Encoding.UTF8.GetString(Convert.FromBase64String(arguments[++index])); }
                catch { return 2; }
            } else return 2;
        }
        name = fixture ? "FixtureOnly" : desktopPilot ? "WhatsappDownloaderPilot" : "ClientInvoiceInbox";
        try {
            if (action == "query") {
                using (var key = Registry.CurrentUser.OpenSubKey(subkey, false)) {
                    object stored = key == null ? null : key.GetValue(name, null, RegistryValueOptions.DoNotExpandEnvironmentNames);
                    if (stored != null && !(stored is string)) return 1;
                    Console.WriteLine(stored == null ? "{\"value\":null}" : "{\"value\":\"" + Convert.ToBase64String(Encoding.UTF8.GetBytes((string)stored)) + "\"}");
                }
            } else if (action == "enable" && value != null && value.Length <= 260 && !value.Contains("\0")) {
                using (var key = Registry.CurrentUser.CreateSubKey(subkey)) key.SetValue(name, value, RegistryValueKind.String);
            } else if (action == "disable") {
                using (var key = Registry.CurrentUser.OpenSubKey(subkey, true)) if (key != null) key.DeleteValue(name, false);
            } else return 2;
            return 0;
        } catch { Console.Error.WriteLine("Windows startup entry could not be accessed."); return 1; }
    }
}
