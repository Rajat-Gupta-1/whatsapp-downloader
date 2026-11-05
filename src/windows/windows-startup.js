import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execute = promisify(execFile);

export function canManageWindowsStartup({ configuration, launcherPath, platform = process.platform, localAppData = process.env.LOCALAPPDATA }) {
  if (platform !== "win32" || configuration.demo || !localAppData || !fs.existsSync(launcherPath)) return false;
  try {
    // The native launcher and environment can spell the same Windows profile
    // with long/8.3 names or an alias. Compare real locations, not spellings.
    const expected = path.join(localAppData, "ClientInvoiceInbox");
    return fs.realpathSync.native(configuration.dataRoot).toLowerCase() === fs.realpathSync.native(expected).toLowerCase();
  } catch { return false; }
}
export function createStartupRegistry({ executablePath = path.resolve(import.meta.dirname, "../../runtime/WindowsStartupEntry.exe"), fixtureKey, desktopPilot = false, run = execute } = {}) {
  const fixtureArguments = fixtureKey ? ["--fixture-key", fixtureKey] : [];
  const command = async args => run(executablePath, [...args, ...(desktopPilot ? ["--desktop-pilot"] : []), ...fixtureArguments], { windowsHide: true, timeout: 10000 });
  return {
    async read() {
      const { stdout } = await command(["query"]);
      const result = JSON.parse(stdout);
      return result.value === null ? null : Buffer.from(result.value, "base64").toString("utf8");
    },
    write(value) { return command(["enable", "--value", Buffer.from(value, "utf8").toString("base64")]); },
    remove() { return command(["disable"]); },
  };
}

export class WindowsStartup {
  constructor({ launcherPath, stateFolder, available = process.platform === "win32", registry = createStartupRegistry(), setupChoicePath = path.resolve(import.meta.dirname, "../../config/startup-choice.json") }) {
    Object.assign(this, { registry, available, setupChoicePath });
    this.command = `"${launcherPath}" --background`;
    this.preferencePath = path.join(stateFolder, "startup-preferences.json");
    this.previousCommand = null;
    this.setupRevision = null;
    this.setupChoiceMissing = false;
    this.busy = false;
    this.status = { available, enabled: false, registered: false,
      detail: available ? "Checking automatic startup…" : "Automatic Windows startup is available in the installed normal app." };
  }

  async initialize() {
    if (!this.available) return;
    try {
      let preference = { enabled: false };
      try { preference = JSON.parse(fs.readFileSync(this.preferencePath, "utf8")); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
      if (typeof preference.enabled !== "boolean" ||
          (preference.command !== undefined && typeof preference.command !== "string"))
        throw new Error("Startup preference is invalid.");
      this.previousCommand = preference.command || null;
      this.setupRevision = preference.setupRevision || null;
      try {
        const choice = JSON.parse(fs.readFileSync(this.setupChoicePath, "utf8"));
        if (typeof choice.enabled !== "boolean" || typeof choice.revision !== "string") throw new Error("Invalid setup choice.");
        if (choice.revision !== this.setupRevision) preference.enabled = choice.enabled;
        this.setupRevision = choice.revision;
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        this.setupChoiceMissing = true;
        throw new Error("Setup's background permission is missing. Run setup again before enabling automatic startup.");
      }
      await this.setEnabled(preference.enabled);
    } catch (error) {
      this.status.error = true;
      this.status.detail = "Automatic startup could not be configured. " + error.message;
    }
  }

  async setEnabled(enabled) {
    if (!this.available) throw new Error("Use the installed normal app to configure Windows startup.");
    if (this.setupChoiceMissing) throw new Error("Run setup again to record background permission before enabling automatic startup.");
    if (typeof enabled !== "boolean") throw new Error("Choose true or false for automatic startup.");
    if (this.command.length > 260) throw new Error("Install in a shorter program path to use Windows automatic startup.");
    if (this.busy) throw new Error("A startup change is already in progress. Try again shortly.");
    this.busy = true;
    try {
      const current = await this.registry.read();
      if (current && current !== this.command && current !== this.previousCommand)
        throw new Error("The startup entry belongs to a different command. No entry was replaced.");
      // Persist operator intent first; a registry failure remains visible and
      // can be retried next launch rather than silently reversing their choice.
      const temporary = this.preferencePath + ".tmp";
      fs.writeFileSync(temporary, JSON.stringify({ enabled, command: this.command, setupRevision: this.setupRevision }, null, 2));
      fs.renameSync(temporary, this.preferencePath);
      this.status.enabled = enabled;
      if (enabled && current !== this.command) await this.registry.write(this.command);
      if (!enabled && current) await this.registry.remove();
      const registered = (await this.registry.read()) === this.command;
      this.status.registered = registered;
      if (registered !== enabled) throw new Error("Windows did not retain the requested startup setting.");
      this.previousCommand = this.command;
      this.status.error = false;
      this.status.detail = enabled
        ? "Registered to start silently after Windows sign-in. Windows Startup apps settings also apply. Closing this page keeps collection running."
        : "Automatic startup is off. Launch the inbox yourself to collect files.";
    } catch (error) {
      this.status.error = true;
      this.status.detail = "Automatic startup needs attention. " + error.message;
      throw error;
    } finally { this.busy = false; }
  }
}
