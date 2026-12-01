import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHmac, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { inspectFolder } from "../storage/group-folders.js";

export const officeLogFolder = String.raw`\\plusone-server\DCSWRepository\Whatsapp downloader logs`;
const maxBytes = 1024 * 1024;
const retainedFiles = 4;
const events = new Set([
  "app_started", "app_stopping", "app_fault", "heartbeat", "share_probe", "connection_state",
  "connection_closed", "connect_requested", "connection_attempt", "queue_accepted",
  "message_repeated", "download_attempt", "download_failed", "download_saved",
  "duplicate_skipped", "duplicate_copy_missing", "duplicate_copy_changed",
  "duplicate_copy_unreadable", "same_name_different_bytes", "share_result", "recovery_result", "history_result", "protocol_selected",
]);
const textFields = {
  state: new Set(["disconnected", "connecting", "syncing", "ready", "qr", "error", "linkRequired", "unlinking"]),
  phase: new Set(["lookup", "identity", "sender", "media", "publication", "worker", "recovery", "history", "server", "process"]),
  status: new Set(["pending", "saved", "duplicate", "failed", "skipped", "success", "unavailable",
    "waiting", "never", "scanning", "incomplete", "checked", "queued", "cancelled"]),
  trigger: new Set(["live", "history", "manual", "automatic", "startup", "shutdown"]),
  errorType: new Set(["Error", "TypeError", "RangeError", "AbortError", "TimeoutError", "SyntaxError"]),
  protocolSource: new Set(["verified", "configured", "cached", "refreshed"]),
  code: new Set(["ENOENT", "EACCES", "EPERM", "ENOSPC", "EIO", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED",
    "ENETUNREACH", "ENOTFOUND", "EBUSY", "ATTACHMENT_IDENTITY_INVALID", "unknown"]),
};

function approvedFields(fields) {
  const safe = {};
  for (const [key, value] of Object.entries(fields)) {
    if (Object.hasOwn(textFields, key) && textFields[key].has(value)) safe[key] = value;
    else if (key === "protocolVersion" && typeof value === "string" && /^2\.3000\.[1-9]\d{0,9}$/.test(value)) safe[key] = value;
    else if (["group", "message", "content", "previous", "destination", "name"].includes(key) &&
        typeof value === "string" && /^[a-f\d]{24}$/.test(value)) safe[key] = value;
    else if (["attempt", "bytes", "disconnectCode", "saved", "pending", "failed", "duplicates", "groups", "uptimeSeconds", "sentAt"].includes(key) &&
        Number.isSafeInteger(value) && value >= 0) safe[key] = value;
  }
  return safe;
}

export function shareableRecord(record, supportId) {
  if (!record || record.supportId !== supportId || !events.has(record.event) ||
      typeof record.time !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(record.time) ||
      typeof record.version !== "string" || !/^(?:\d+\.\d+\.\d+|unknown)$/.test(record.version) ||
      typeof record.computer !== "string" || !/^[a-zA-Z0-9_-]{0,63}$/.test(record.computer) ||
      !Number.isSafeInteger(record.pid) || record.pid <= 0)
    throw new Error("Invalid diagnostic record.");
  return { time: record.time, event: record.event, version: record.version, supportId,
    computer: record.computer, pid: record.pid, ...approvedFields(record) };
}

export class DiagnosticLog {
  constructor({ stateFolder, sharedFolder = "", version, runCopy = execFile, byteLimit = maxBytes }) {
    Object.assign(this, { sharedFolder, runCopy, byteLimit });
    this.version = /^\d+\.\d+\.\d+$/.test(version) ? version : "unknown";
    this.folder = path.join(stateFolder, "diagnostics");
    this.uploading = false;
    this.lastSharedAt = null;
    this.sharedState = sharedFolder ? "waiting" : "off";
    this.localState = "ready";
    this.disabled = false;
    try {
      inspectFolder(this.folder, { mustExist: false });
      fs.mkdirSync(this.folder, { recursive: true, mode: 0o700 });
      const identityFile = path.join(this.folder, "support-id.txt");
      if (fs.existsSync(identityFile) && fs.lstatSync(identityFile).isSymbolicLink()) throw new Error("Invalid support identity.");
      if (!fs.existsSync(identityFile)) fs.writeFileSync(identityFile, randomUUID(), { flag: "wx", mode: 0o600 });
      this.supportId = fs.readFileSync(identityFile, "utf8").trim();
      if (!/^[a-f\d-]{36}$/.test(this.supportId)) throw new Error("Invalid support identity.");
      this.computer = os.hostname().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 63);
    } catch { this.localState = "unavailable"; this.disabled = true; }
  }

  reference(value) {
    if (!this.supportId || typeof value !== "string" || !value) return undefined;
    return createHmac("sha256", this.supportId).update(value).digest("hex").slice(0, 24);
  }

  record(event, fields = {}) {
    if (this.disabled || !events.has(event)) return;
    try {
      const safe = approvedFields(fields);
      const line = JSON.stringify({ time: new Date().toISOString(), event, version: this.version,
        supportId: this.supportId, computer: this.computer, pid: process.pid, ...safe }) + "\n";
      inspectFolder(this.folder);
      const current = path.join(this.folder, "events.jsonl");
      for (const name of ["events.jsonl", "events.1.jsonl", "events.2.jsonl", "events.3.jsonl"]) {
        const file = path.join(this.folder, name);
        if (fs.existsSync(file) && (!fs.lstatSync(file).isFile() || fs.lstatSync(file).isSymbolicLink()))
          throw new Error("Invalid diagnostic file.");
      }
      if (fs.existsSync(current) && fs.statSync(current).size + Buffer.byteLength(line) > this.byteLimit) {
        fs.rmSync(path.join(this.folder, "events.3.jsonl"), { force: true });
        for (let index = retainedFiles - 2; index >= 0; index--) {
          const source = path.join(this.folder, index ? "events." + index + ".jsonl" : "events.jsonl");
          if (fs.existsSync(source)) fs.renameSync(source, path.join(this.folder, "events." + (index + 1) + ".jsonl"));
        }
      }
      fs.appendFileSync(current, line, { mode: 0o600 });
      this.localState = "ready";
    } catch { this.localState = "unavailable"; }
  }

  status() {
    return { supportId: this.supportId || null, localState: this.localState, localFolder: this.folder,
      sharedFolder: this.sharedFolder, sharedState: this.sharedState, lastSharedAt: this.lastSharedAt };
  }

  sync() {
    if (this.uploading || this.disabled || !this.sharedFolder) return;
    this.uploading = true;
    this.sharedState = "sending";
    try {
      this.copyProcess = this.runCopy(process.execPath, [fileURLToPath(new URL("./share-diagnostics.js", import.meta.url)),
        this.folder, this.sharedFolder, this.supportId], {
        windowsHide: true, timeout: 10000, maxBuffer: 1024,
      }, error => {
        this.uploading = false;
        this.copyProcess = null;
        this.sharedState = error ? "unavailable" : "sent";
        if (!error) this.lastSharedAt = new Date().toISOString();
        this.record("share_result", { status: error ? "unavailable" : "success" });
      });
    } catch { this.uploading = false; this.sharedState = "unavailable"; }
  }

  start() {
    this.sync();
    this.timer = setInterval(() => this.sync(), 60000);
    this.timer.unref();
  }

  stop() {
    clearInterval(this.timer);
    this.copyProcess?.kill();
  }
}
