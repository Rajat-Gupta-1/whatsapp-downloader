import { EventEmitter } from "node:events";

export class DemoConnection extends EventEmitter {
  constructor() {
    super();
    this.status = {
      state: "disconnected",
      detail: "Demo mode uses fictional groups and sample files.",
      qrCode: null,
    };
    this.messages = new Map();
    this.counter = 0;
    this.sessionVersion = 0;
  }
  isReady() {
    return this.status.state === "ready";
  }
  async connect() {
    this.sessionVersion++;
    this.status = {
      state: "ready",
      detail: "Demo connected. No WhatsApp account is accessed.",
      qrCode: null,
    };
    this.emit("ready");
  }
  async listGroups() {
    return [
      {
        groupId: "120363000001@g.us",
        groupName: "ABC Traders · Purchase invoices",
      },
      {
        groupId: "120363000002@g.us",
        groupName: "Sunrise Services · Accounts",
      },
    ];
  }
  async getMessage(messageId) {
    return this.messages.get(messageId);
  }
  async fetchHistory(groupId, { limit }) {
    const messages = [...this.messages.values()]
      .filter((message) => message.from === groupId)
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-limit);
    return {
      messages,
      boundaryReached: false,
      detail:
        "Demo history is kept only in memory for this run. This does not verify real WhatsApp recovery.",
    };
  }
  sendExample(groupId, sameContent = false, { timestamp = Math.floor(Date.now() / 1000) } = {}) {
    if (!this.isReady()) throw new Error("Connect the demo first.");
    this.counter++;
    const id = `demo-${Date.now()}-${this.counter}`;
    const message = {
      from: groupId,
      fromMe: false,
      hasMedia: true,
      type: "document",
      timestamp,
      id: { _serialized: id },
      downloadMedia: async () => ({
        filename: "sample-invoice.csv",
        mimetype: "text/csv",
        data: Buffer.from(
          `Invoice,Amount\nDEMO-${sameContent ? "repeat" : id},1250\n`,
        ).toString("base64"),
      }),
    };
    this.messages.set(id, message);
    this.emit("message", message);
  }
  async unlink() { this.sessionVersion++; this.status = { state: "disconnected", detail: "Demo unlinked. No real account was accessed.", qrCode: null }; }
  async stop() {}
}
