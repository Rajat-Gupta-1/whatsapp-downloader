import { isAttachmentMessage } from "./attachment-downloader.js";
import { messageGroupId } from "../whatsapp/message-identity.js";

export class HistoryRecovery {
  constructor({
    store,
    source,
    downloader,
    configuration,
    now = Date.now,
    onError = console.error,
  }) {
    this.store = store;
    this.source = source;
    this.downloader = downloader;
    this.configuration = configuration;
    this.now = now;
    this.onError = onError;
    this.running = null;
    this.stopping = false;
    this.timer = null;
  }

  start() {
    if (this.timer || this.stopping) return;
    this.timer = setInterval(() => {
      void this.run();
    }, this.configuration.recoveryIntervalSeconds * 1000);
    this.timer.unref();
  }

  run() {
    if (this.running) return this.running;
    if (this.stopping || !this.source.isReady()) return Promise.resolve();
    this.running = this.scanGroups()
      .catch((error) => this.onError(error))
      .finally(() => {
        this.running = null;
      });
    return this.running;
  }

  async scanGroups() {
    for (const group of this.store.listGroups()) {
      if (this.stopping || !this.source.isReady()) return;
      if (!this.store.getGroup(group.groupId)?.enabled) continue;
      await this.scanGroup(group);
      await new Promise((resolve) => setImmediate(resolve));
    }
  }

  async scanGroup(group) {
    const groupId = group.groupId;
    const lastAttemptAt = this.now();
    const through = Math.floor(lastAttemptAt / 1000) - 1;
    const earliest = this.store.earliestMonitoringTime(groupId);
    const previous = this.store.getRecoveryState(groupId);
    if (
      earliest === null ||
      earliest > through ||
      previous.checkedThrough > through
    ) {
      this.store.recordRecovery(groupId, {
        status: "waiting",
        lastAttemptAt,
        detail:
          "Waiting for a finished monitoring second and a clock at or beyond the last check. No recovery checkpoint was advanced.",
      });
      return;
    }
    const since = Math.max(
      earliest,
      previous.checkedThrough === null ? earliest : previous.checkedThrough - 1,
    );
    this.store.recordRecovery(groupId, {
      status: "scanning",
      lastAttemptAt,
      detail: "Checking available WhatsApp history for missed attachments…",
    });
    try {
      const result = await this.source.fetchHistory(groupId, {
        since,
        through,
        limit: this.configuration.maximumRecoveryMessages,
      });
      if (
        this.stopping ||
        !this.source.isReady() ||
        !this.store.getGroup(groupId)?.enabled
      ) {
        this.store.recordRecovery(groupId, {
          status: "incomplete",
          detail:
            "Connection or monitoring changed during the check. The earlier checkpoint was retained.",
        });
        return;
      }
      if (
        !Array.isArray(result.messages) ||
        result.messages.length > this.configuration.maximumRecoveryMessages ||
        typeof result.boundaryReached !== "boolean"
      )
        throw new Error("Invalid history adapter response.");
      for (const message of result.messages) {
        if (
          messageGroupId(message) !== groupId ||
          !message.id?._serialized ||
          !Number.isFinite(message.timestamp)
        ) {
          throw new Error(
            "Recovered message identity does not match the selected group.",
          );
        }
        if (
          message.timestamp < since ||
          message.timestamp > through ||
          message.isStatus ||
          !isAttachmentMessage(message) ||
          !this.store.isEligible(groupId, message.timestamp)
        )
          continue;
        this.downloader.receive(message);
        // A checkpoint can advance only after every exposed eligible ID is durable.
        const accepted = this.store.getDownload(message.id._serialized);
        if (!accepted || accepted.groupId !== groupId)
          throw new Error(
            "An eligible recovered attachment could not be queued. Checkpoint retained.",
          );
      }
      if (result.boundaryReached) {
        this.store.recordRecovery(groupId, {
          status: "checked",
          checkedThrough: through,
          lastCheckedAt: this.now(),
          detail:
            "Checked the available history and queued eligible attachments. Download failures are listed separately; unavailable/deleted messages cannot be guaranteed.",
        });
      } else {
        this.store.recordRecovery(groupId, {
          status: "incomplete",
          detail:
            result.detail ||
            "Available history did not reach the requested boundary. Exposed eligible files were queued; the earlier checkpoint was retained.",
        });
      }
    } catch (error) {
      this.store.recordRecovery(groupId, {
        status: "failed",
        detail: `History check failed: ${String(error.message ?? error)}`,
      });
    }
  }

  async stop() {
    this.stopping = true;
    clearInterval(this.timer);
    await this.running;
  }
}
