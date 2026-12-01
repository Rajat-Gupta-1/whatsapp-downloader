import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fetchLatestWaWebVersion } from "@whiskeysockets/baileys";

// Verified against a fresh QR handshake for the pinned adapter release.
export const verifiedProtocolVersion = [2, 3000, 1056665813];
export function validProtocolVersion(value) {
  return Array.isArray(value) && value.length === 3 && value[0] === 2 &&
    value[1] === 3000 && Number.isSafeInteger(value[2]) && value[2] > 0 && value[2] <= 9999999999;
}

export class ProtocolVersion {
  constructor(configuration, { fetchVersion = fetchLatestWaWebVersion, now = Date.now } = {}) {
    Object.assign(this, { configuration, fetchVersion, now });
    this.cacheFile = path.join(configuration.stateFolder, "whatsapp-protocol.json");
    this.version = configuration.whatsappWebVersion || [...verifiedProtocolVersion];
    this.source = configuration.whatsappWebVersion ? "configured" : "verified";
    this.rejected = false;
    this.nextRefreshAt = 0;
    if (configuration.whatsappWebVersion) return;
    try {
      const entry = fs.lstatSync(this.cacheFile);
      if (!entry.isFile() || entry.isSymbolicLink() || entry.size > 256) return;
      const cached = JSON.parse(fs.readFileSync(this.cacheFile, "utf8"));
      if (validProtocolVersion(cached.version)) {
        this.version = cached.version;
        this.source = "cached";
      }
    } catch { /* A missing or invalid cache uses the release's verified version. */ }
  }

  async select() {
    if (this.rejected) {
      if (this.configuration.whatsappWebVersion)
        throw new Error("The configured WhatsApp protocol was rejected. Ask the coordinator to update the app configuration.");
      if (this.now() < this.nextRefreshAt)
        throw new Error("WhatsApp rejected the protocol version. The app will check for an updated version shortly.");
      this.nextRefreshAt = this.now() + 5 * 60000;
      const controller = new AbortController();
      let timer;
      try {
        const result = await Promise.race([
          this.fetchVersion({ signal: controller.signal }),
          new Promise(resolve => { timer = setTimeout(() => { controller.abort(); resolve(null); }, 8000); }),
        ]);
        if (!result?.isLatest || !validProtocolVersion(result.version) ||
            result.version.join(".") === this.version.join("."))
          throw new Error("No newer supported WhatsApp protocol was available. Check the network or ask the coordinator for an app update.");
        this.version = [...result.version];
        this.source = "refreshed";
        this.rejected = false;
      } finally { clearTimeout(timer); controller.abort(); }
    }
    this.configuration.diagnostics?.record("protocol_selected", {
      protocolVersion: this.version.join("."), protocolSource: this.source,
    });
    return [...this.version];
  }

  reject() { this.rejected = true; }

  confirm() {
    if (this.configuration.whatsappWebVersion) return;
    const temporary = path.join(this.configuration.stateFolder, "protocol-" + randomUUID() + ".tmp");
    try {
      if (fs.existsSync(this.cacheFile) && (!fs.lstatSync(this.cacheFile).isFile() || fs.lstatSync(this.cacheFile).isSymbolicLink())) return;
      fs.writeFileSync(temporary, JSON.stringify({ version: this.version }), { flag: "wx", mode: 0o600 });
      fs.renameSync(temporary, this.cacheFile);
    } catch {
      this.configuration.diagnostics?.record("app_fault", { phase: "process", code: "unknown" });
    } finally { try { fs.unlinkSync(temporary); } catch {} }
  }
}
