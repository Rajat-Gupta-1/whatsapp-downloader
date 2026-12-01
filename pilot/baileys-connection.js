import { EventEmitter } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import QRCode from "qrcode";
import makeWASocket, { Browsers, DisconnectReason, downloadContentFromMessage, useMultiFileAuthState } from "@whiskeysockets/baileys";
import pino from "pino";
import { validateGroupId } from "../src/storage/safe-paths.js";
import { inspectFolder } from "../src/storage/group-folders.js";
import { AttachmentIndex } from "./attachment-index.js";
import { phoneNumberFromJid } from "../src/whatsapp/sender-identity.js";
import { ProtocolVersion } from "./protocol-version.js";

const logger = pino({ level: "silent" });
const mediaTypes = new Map([
  ["documentMessage", "document"], ["imageMessage", "image"],
  ["videoMessage", "video"], ["audioMessage", "audio"], ["stickerMessage", "sticker"],
]);

function attachmentContent(message) {
  for (let depth = 0; depth < 4 && message; depth++) {
    if (message.viewOnceMessage || message.viewOnceMessageV2 || message.viewOnceMessageV2Extension) return;
    const inner = message.ephemeralMessage?.message || message.documentWithCaptionMessage?.message;
    if (!inner) return message;
    message = inner;
  }
}

export class BaileysConnection extends EventEmitter {
  constructor(configuration, { isSelectedGroup, makeSocket = makeWASocket, readAuth = useMultiFileAuthState, download = downloadContentFromMessage }) {
    super();
    Object.assign(this, { configuration, isSelectedGroup, makeSocket, readAuth, download });
    this.authFolder = path.join(configuration.stateFolder, "baileys-auth");
    this.status = { state: "disconnected", detail: "Connect WhatsApp to begin.", qrCode: null };
    this.sessionVersion = 0;
    this.index = new AttachmentIndex(configuration.stateFolder, Math.max(configuration.maximumHistoryImportMessages, configuration.maximumRecoveryMessages));
    this.closed = false;
    this.unlinking = false;
    this.connectionTask = null;
    this.credentialWrites = Promise.resolve();
    this.downloadController = new AbortController();
    this.protocol = new ProtocolVersion(configuration);
  }

  isReady() { return this.status.state === "ready"; }

  setStatus(state, detail, qrCode = null) {
    if (this.status.state !== state && (state === "ready" || this.isReady())) this.sessionVersion++;
    this.status = { state, detail, qrCode };
    this.emit("status", this.status);
  }

  hasSavedSession() {
    return fs.existsSync(path.join(this.authFolder, "creds.json"));
  }

  async connect() {
    if (this.closed || this.unlinking || this.socket || this.connectionTask) return;
    this.setStatus("connecting", "Starting the WhatsApp connection…");
    this.connectionTask = this.openSocket();
    try { await this.connectionTask; }
    catch (error) {
      this.configuration.diagnostics?.record("app_fault", { phase: "process", code: error?.code || "unknown" });
      this.closeSocket();
      if (!this.closed) this.setStatus("error", this.protocol.rejected
        ? "WhatsApp rejected this connection version. The app will check for an update when the network is available. Try again shortly or ask the coordinator for the latest installer."
        : "WhatsApp could not start. Check the network and try Connect WhatsApp again.");
    } finally { this.connectionTask = null; }
  }

  async openSocket() {
    this.configuration.diagnostics?.record("connection_attempt", { trigger: "automatic", state: this.status.state });
    await this.credentialWrites;
    if (this.closed) return;
    inspectFolder(this.configuration.stateFolder);
    fs.mkdirSync(this.authFolder, { recursive: true, mode: 0o700 });
    this.inspectAuthFolder();
    const { state, saveCreds } = await this.readAuth(this.authFolder);
    if (this.closed) return;
    const version = await this.protocol.select();
    if (this.closed || this.unlinking) return;
    const socket = this.makeSocket({
      auth: state, logger, browser: Browsers.windows("Desktop"), version,
      markOnlineOnConnect: false, syncFullHistory: false,
      connectTimeoutMs: 30000, defaultQueryTimeoutMs: 30000,
    });
    this.socket = socket;
    this.linkTimer = setTimeout(() => {
      if (this.socket !== socket || this.isReady() || this.status.state === "qr") return;
      this.closeSocket();
      this.setStatus("error", "WhatsApp did not finish connecting. Try again.");
    }, 60000);
    socket.ev.on("creds.update", () => {
      if (this.socket !== socket) return;
      this.credentialWrites = this.credentialWrites.then(saveCreds).catch(() => {
        if (this.socket !== socket || this.unlinking || this.closed) return;
        this.closeSocket();
        this.setStatus("error", "The pilot could not save its WhatsApp session.");
      });
    });
    socket.ev.on("connection.update", update => void this.updateConnection(socket, update));
    socket.ev.on("messages.upsert", ({ messages, requestId }) => {
      if (this.socket === socket && !requestId) this.acceptMessages(messages);
    });
    socket.ev.on("messaging-history.set", ({ messages }) => {
      if (this.socket === socket) this.acceptMessages(messages);
    });
  }

  async updateConnection(socket, update) {
    if (this.socket !== socket || this.closed || this.unlinking) return;
    if (update.connection === "close") {
      const code = update.lastDisconnect?.error?.output?.statusCode;
      this.configuration.diagnostics?.record("connection_closed", { disconnectCode: code });
      if (code === 405) this.protocol.reject();
      this.closeSocket();
      const needsLink = code === DisconnectReason.loggedOut || code === DisconnectReason.badSession ||
        code === DisconnectReason.connectionReplaced || code === DisconnectReason.forbidden;
      this.setStatus(needsLink ? "linkRequired" : "disconnected", needsLink
        ? "WhatsApp requires attention (code " + (code || "unknown") + "). Review Linked devices, then click Connect WhatsApp to link again."
        : "WhatsApp disconnected (code " + (code || "unknown") + "). The app will retry automatically.");
      return;
    }
    if (update.connection === "open") {
      this.protocol.confirm();
      clearTimeout(this.linkTimer);
      this.setStatus("ready", "Connected. Enabled client groups are being monitored.");
      this.emit("ready");
      return;
    }
    if (update.qr) {
      this.protocol.confirm();
      const generation = this.qrGeneration = (this.qrGeneration || 0) + 1;
      try {
        const image = await QRCode.toDataURL(update.qr, { margin: 2, width: 280 });
        if (this.socket === socket && !this.isReady() && !this.unlinking && this.qrGeneration === generation)
          this.setStatus("qr", "Scan using WhatsApp → Linked devices → Link a device.", image);
      } catch {
        if (this.socket === socket && !this.isReady()) {
          this.closeSocket();
          this.setStatus("error", "Could not display the QR code. Try connecting again.");
        }
      }
    }
  }

  acceptMessages(messages) {
    for (const record of messages) {
      let descriptor;
      try { descriptor = this.attachment(record); } catch { continue; }
      if (!descriptor) continue;
      try { this.index.add(descriptor); }
      catch {
        this.closeSocket();
        this.setStatus("error", "The pilot could not save attachment metadata. Check disk space and try again.");
        return;
      }
      // Offline deliveries and history batches can arrive after the initial
      // ready scan. Queue every validated descriptor through the same persisted
      // monitoring-period checks, including while the socket is still syncing.
      this.emit("message", this.downloadable(descriptor));
    }
  }

  attachment({ key, message, messageTimestamp }) {
    const groupId = validateGroupId(key.remoteJid);
    const timestamp = Number(messageTimestamp);
    if (!this.isSelectedGroup(groupId) || !Number.isSafeInteger(timestamp) || timestamp <= 0 ||
        typeof key.id !== "string" || !/^[a-z\d_-]{1,150}$/i.test(key.id) || typeof key.fromMe !== "boolean") return;
    const content = attachmentContent(message);
    const [field, type] = [...mediaTypes].find(([name]) => content?.[name]) || [];
    const media = content?.[field];
    if (!media || media.viewOnce || typeof media.directPath !== "string" || media.directPath.length > 4096 ||
        !/^\/v\/[a-z0-9._%/-]+(?:\?|$)/i.test(media.directPath) || /[\\\s#]/.test(media.directPath) || media.mediaKey?.length !== 32 ||
        media.fileSha256?.length !== 32 || typeof media.mimetype !== "string") return;
    if (key.participant && !/^[a-z\d:@.-]{1,120}$/i.test(key.participant)) return;
    const fromMe = key.fromMe;
    const id = `baileys:${groupId}:${fromMe ? "out" : "in"}:${key.participant || ""}:${key.id}`;
    // Keep only the attachment fields needed by the downloader and protocol decoder.
    const { directPath, mediaKey, mimetype, fileLength, fileName, fileSha256 } = media;
    return {
      id, groupId, fromMe, timestamp, type, directPath, mimetype,
      participant: key.participant,
      participantAlt: typeof key.participantAlt === "string" && /^[a-z\d:@.-]{1,120}$/i.test(key.participantAlt)
        ? key.participantAlt : undefined,
      fileLength: Number(fileLength) || null, fileName: typeof fileName === "string" ? fileName.slice(0, 512) : undefined,
      mediaKey: Buffer.from(mediaKey).toString("base64"),
      fileSha256: Buffer.from(fileSha256).toString("base64"),
    };
  }

  downloadable(descriptor) {
    const { id, groupId, fromMe, timestamp, type } = descriptor;
    return {
      id: { _serialized: id }, fromMe, from: fromMe ? undefined : groupId, to: fromMe ? groupId : undefined,
      timestamp, type, hasMedia: true,
      author: descriptor.participant || descriptor.id.match(/^baileys:[^:]+:(?:in|out):(.*):[^:]+$/)?.[1],
      participantAlt: descriptor.participantAlt,
      downloadMedia: () => this.downloadAttachment(type, descriptor),
    };
  }

  async resolveSenderPhone(message) {
    const author = message.author || (message.fromMe ? this.socket?.user?.id : null);
    const direct = phoneNumberFromJid(author);
    const alternate = phoneNumberFromJid(message.participantAlt);
    if (direct && alternate && direct !== alternate) return null;
    if (direct) return direct;
    if (typeof author === "string" && /^[1-9]\d*(?::\d+)?@lid$/.test(author)) {
      if (alternate) return alternate;
      const mapped = await this.socket?.signalRepository?.lidMapping?.getPNForLID(author);
      return phoneNumberFromJid(mapped);
    }
    return null;
  }

  async downloadAttachment(type, { directPath, mediaKey, mimetype, fileLength, fileName, fileSha256 }) {
    const limit = this.configuration.maximumFileSizeMegabytes * 1024 * 1024;
    if (Number(fileLength) > limit) throw new Error("Attachment exceeds the configured size limit.");
    const signal = AbortSignal.any([AbortSignal.timeout(60000), this.downloadController.signal]);
    const hash = createHash("sha256");
    let size = 0;
    const chunks = [];
    try {
      const stream = await this.download({ directPath, mediaKey: Buffer.from(mediaKey, "base64") }, type, { options: { signal, redirect: "error" } });
      for await (const chunk of stream) {
        size += chunk.length;
        if (size > limit) break;
        hash.update(chunk);
        chunks.push(chunk);
      }
    } catch {
      // Transport exceptions can include a signed media URL.
      throw new Error("WhatsApp did not provide the attachment bytes.");
    }
    if (size > limit) throw new Error("Attachment exceeds the configured size limit.");
    if (!hash.digest().equals(Buffer.from(fileSha256, "base64"))) {
      throw Object.assign(new Error("Attachment bytes do not match WhatsApp's declared hash."), { code: "ATTACHMENT_IDENTITY_INVALID" });
    }
    return { data: Buffer.concat(chunks, size).toString("base64"), mimetype, filename: fileName, filesize: size };
  }

  async listGroups() {
    if (!this.isReady()) throw new Error("Connect WhatsApp before refreshing groups.");
    const socket = this.socket;
    const groups = await socket.groupFetchAllParticipating().catch(() => {
      throw new Error("Could not refresh WhatsApp groups. Try again after reconnecting.");
    });
    if (this.socket !== socket || !this.isReady()) throw new Error("WhatsApp disconnected during group refresh.");
    return Object.values(groups).flatMap(group => {
      try { return [{ groupId: validateGroupId(group.id), groupName: group.subject || "WhatsApp group" }]; }
      catch { return []; }
    });
  }

  async getMessage(messageId) {
    if (!this.isReady()) throw new Error("WhatsApp is disconnected.");
    const descriptor = this.index.find(messageId);
    return descriptor && this.downloadable(descriptor);
  }

  async fetchHistory(groupId, { since, limit }) {
    if (!this.isReady() || !this.isSelectedGroup(validateGroupId(groupId))) throw new Error("Selected group is unavailable.");
    if (!Number.isFinite(since) || !Number.isInteger(limit) || limit < 1 || limit > 20000) throw new Error("Invalid history limit.");
    const messages = this.index.history(groupId, since, limit).map(descriptor => this.downloadable(descriptor));
    // The delivery index cannot establish continuous coverage of a chat.
    return { messages, boundaryReached: false, detail: "Only attachments exposed to this pilot session were checked. Full date coverage could not be verified." };
  }

  inspectAuthFolder() {
    inspectFolder(this.authFolder);
    for (const entry of fs.readdirSync(this.authFolder, { withFileTypes: true })) {
      if (!entry.isFile() || entry.isSymbolicLink() || !entry.name.endsWith(".json"))
        throw new Error("The pilot session contains an unexpected entry.");
    }
  }

  async unlink() {
    if (!this.isReady() || this.unlinking) throw new Error("Connect WhatsApp before unlinking this pilot.");
    this.inspectAuthFolder();
    this.unlinking = true;
    this.setStatus("unlinking", "Unlinking the pilot from WhatsApp…");
    try {
      await this.socket.logout();
      this.closeSocket();
      await this.credentialWrites;
      this.inspectAuthFolder();
      for (const name of fs.readdirSync(this.authFolder)) fs.unlinkSync(path.join(this.authFolder, name));
      this.index.clear();
      this.setStatus("disconnected", "WhatsApp unlinked. Saved files were retained.");
    } catch {
      this.closeSocket();
      this.setStatus("linkRequired", "Check WhatsApp Linked devices before trying again.");
      throw new Error("Unlink could not finish. Saved files were retained.");
    } finally { this.unlinking = false; }
  }

  closeSocket() {
    clearTimeout(this.linkTimer);
    const socket = this.socket;
    this.socket = null;
    this.downloadController?.abort();
    this.downloadController = new AbortController();
    socket?.end(undefined);
  }

  async stop() {
    this.closed = true;
    this.closeSocket();
    this.setStatus("disconnected", "Pilot stopped.");
    await this.connectionTask?.catch(() => {});
    await this.credentialWrites;
    this.index.close();
  }
}
