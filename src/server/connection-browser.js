import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { installedBrowsers } from "../whatsapp/browser-discovery.js";

// The API accepts known browser IDs, never a user-supplied executable path.
export class ConnectionBrowser {
  constructor({ configuration, source, discover = installedBrowsers }) {
    Object.assign(this, { configuration, source, discover });
  }

  canChange() {
    return !this.configuration.standalonePilot && !this.configuration.demo && !this.source.closed && !this.source.unlinking &&
      !this.source.connectionTask && ["disconnected", "error"].includes(this.source.status.state);
  }

  state() {
    if (this.configuration.demo || this.configuration.standalonePilot) return null;
    const browsers = this.discover();
    const configured = this.configuration.browserExecutable || "";
    const matching = browsers.find(browser => path.resolve(browser.executablePath).toLowerCase() === path.resolve(configured || ".").toLowerCase());
    const selected = !configured ? "auto" : matching?.id || "custom";
    const choices = [{ id: "auto", label: "Automatic (Chrome first)" }, ...browsers.map(({ id, label }) => ({ id, label }))];
    if (selected === "custom") choices.push({ id: "custom", label: "Custom configured browser", disabled: true });
    return { selected, choices, canChange: this.canChange() };
  }

  select(id) {
    if (!["auto", "chrome", "edge"].includes(id)) throw new Error("Choose Automatic, Google Chrome or Microsoft Edge.");
    if (!this.canChange()) throw new Error("Change browsers only when WhatsApp is disconnected or showing a connection error.");
    const browser = id === "auto" ? null : this.discover().find(browser => browser.id === id);
    if (id !== "auto" && !browser) throw new Error("That browser is not installed. Install it or choose another listed browser.");
    const root = this.configuration.dataRoot;
    if (!root || !path.isAbsolute(root)) throw new Error("The application's settings folder is unavailable.");
    const settingsPath = path.join(root, "config.json");
    const entry = fs.lstatSync(settingsPath);
    if (!entry.isFile() || entry.isSymbolicLink()) throw new Error("The application settings file could not be verified.");
    const settings = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) throw new Error("The application settings must be a JSON object.");
    const executable = browser?.executablePath || "";
    const temporary = path.join(root, ".browser-settings-" + randomUUID() + ".tmp");
    try {
      fs.writeFileSync(temporary, JSON.stringify({ ...settings, browserExecutable: executable }, null, 2) + "\n", { flag: "wx", mode: 0o600 });
      fs.renameSync(temporary, settingsPath);
    } finally {
      try { fs.unlinkSync(temporary); } catch (error) { if (error.code !== "ENOENT") throw error; }
    }
    this.configuration.browserExecutable = executable;
  }
}
