import { isAttachmentMessage } from "./attachment-downloader.js";
import { messageGroupId } from "../whatsapp/message-identity.js";
import { groupDestination } from "../storage/group-folders.js";
import { importDateRange, maximumImportEndDate } from "./import-date-range.js";

export class HistoricalImports {
  constructor({ store, source, downloader, configuration }) {
    Object.assign(this, { store, source, downloader, configuration });
    this.running = null;
    this.stopping = false;
    this.timer = null;
    store.resetInterruptedImports();
  }

  request(groupId, startDate, endDate) {
    if (!this.source.isReady()) throw new Error("Connect WhatsApp before importing older files.");
    const group = this.store.getGroup(groupId);
    if (!group?.enabled) throw new Error("Select an enabled client group for this import.");
    const range = importDateRange(startDate, endDate, this.configuration.timeZone);
    const job = this.store.createHistoryImport({
      groupId, ...range,
      messageLimit: this.configuration.maximumHistoryImportMessages ?? 10000,
      destinationPath: groupDestination(group, this.configuration),
      relativeFolder: `${range.startDate} to ${range.endDate}`,
    });
    void this.run();
    return job;
  }

  start() {
    if (this.timer || this.stopping) return;
    this.timer = setInterval(() => void this.run(), this.configuration.recoveryIntervalSeconds * 1000);
    this.timer.unref();
  }

  run() {
    if (this.running) return this.running;
    if (this.stopping || !this.source.isReady()) return Promise.resolve();
    this.running = this.drain().catch((error) => {
      console.error("Historical import worker stopped:", error.message);
    }).finally(() => { this.running = null; });
    return this.running;
  }

  async drain() {
    while (!this.stopping && this.source.isReady()) {
      const job = this.store.nextHistoryImport();
      if (!job) return;
      this.store.updateHistoryImport(job.importId, "scanning", "Checking the explicitly requested message date range…");
      try {
        if (job.endDate > maximumImportEndDate(job.startDate))
          throw new Error("This older request exceeds 91 inclusive days. Create smaller requests; already accepted files are retained.");
        const result = await this.source.fetchHistory(job.groupId, {
          since: job.since, through: job.before - 1, limit: job.messageLimit,
        });
        if (this.store.getHistoryImport(job.importId).status === "cancelled") continue;
        if (this.stopping || !this.source.isReady() || !this.store.getGroup(job.groupId)?.enabled) {
          this.store.updateHistoryImport(job.importId, "queued", "Waiting for connection and group monitoring to resume. Accepted files were retained.");
          return;
        }
        if (!Array.isArray(result.messages) || result.messages.length > job.messageLimit ||
          typeof result.boundaryReached !== "boolean")
          throw new Error("Invalid available-history response.");
        for (const [index, message] of result.messages.entries()) {
          if (this.store.getHistoryImport(job.importId).status === "cancelled") break;
          if (this.stopping || !this.source.isReady() || !this.store.getGroup(job.groupId)?.enabled) {
            this.store.updateHistoryImport(job.importId, "queued", "Import paused; accepted files and the requested range were retained.");
            break;
          }
          if (messageGroupId(message) !== job.groupId || !message.id?._serialized || !Number.isFinite(message.timestamp))
            throw new Error("Imported message identity does not match its selected group.");
          if (message.timestamp < job.since || message.timestamp >= job.before ||
            message.isStatus || !isAttachmentMessage(message)) continue;
          if (!this.downloader.receiveImported(message, job.importId))
            throw new Error("An eligible historical attachment could not be accepted.");
          if (index % 25 === 0) await new Promise((resolve) => setImmediate(resolve));
        }
        if (this.store.getHistoryImport(job.importId).status === "scanning")
          this.store.updateHistoryImport(job.importId, result.boundaryReached ? "checked" : "incomplete",
            result.boundaryReached
              ? "Checked available history for this range. Review file outcomes; unavailable or deleted files cannot be guaranteed."
              : (result.detail || "Available history did not reach the requested start. Exposed in-range files were queued; coverage remains incomplete."));
      } catch (error) {
        if (this.store.getHistoryImport(job.importId).status === "cancelled") continue;
        this.store.updateHistoryImport(job.importId,
          this.stopping || !this.source.isReady() ? "queued" : "failed",
          `Import check did not finish: ${String(error.message ?? error)}`);
        if (this.stopping || !this.source.isReady()) return;
      }
      await new Promise((resolve) => setImmediate(resolve));
    }
  }

  retry(importId) {
    const job = this.store.getHistoryImport(importId);
    if (!job || !["failed", "incomplete"].includes(job.status))
      throw new Error("Only failed or incomplete import checks can be retried.");
    if (job.endDate > maximumImportEndDate(job.startDate))
      throw new Error("This older request exceeds 91 inclusive days. Create smaller date-range requests instead.");
    this.store.updateHistoryImport(importId, "queued", "Explicit range queued for another bounded check.",
      this.configuration.maximumHistoryImportMessages ?? 10000);
    void this.run();
  }

  cancel(importId) {
    const job = this.store.getHistoryImport(importId);
    if (!job || !["queued", "scanning"].includes(job.status)) throw new Error("This import is not active.");
    this.store.updateHistoryImport(importId, "cancelled", "Searching cancelled. Files already accepted remain in the download queue.");
  }

  async stop() {
    this.stopping = true;
    clearInterval(this.timer);
    await this.running;
  }
}
