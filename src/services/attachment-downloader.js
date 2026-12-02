import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID, randomInt } from "node:crypto";
import mime from "mime-types";
import {
  containedPath,
  ensureSafeDirectory,
  monthForTimestamp,
  safeFileName,
} from "../storage/safe-paths.js";
import { groupDestination, inspectFolder } from "../storage/group-folders.js";
import { messageGroupId } from "../whatsapp/message-identity.js";
import { messageSenderPhone } from "../whatsapp/sender-identity.js";

const hashBytes = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Mark-of-the-Web: Windows/Office then warn before running scripts, programs or
// macros sent by group members. The URL fields are omitted, so no message
// details are written. Folders without alternate data streams (FAT/exFAT and
// some network shares) cannot keep the marker; the attachment is still saved.
export function markAsInternetDownload(filePath, platform = process.platform) {
  if (platform !== "win32") return false;
  try {
    fs.writeFileSync(`${filePath}:Zone.Identifier`, "[ZoneTransfer]\r\nZoneId=3\r\n");
    return true;
  } catch {
    return false;
  }
}
const attachmentTypes = new Set([
  "document",
  "image",
  "video",
  "audio",
  "ptt",
  "sticker",
]);

export function isAttachmentMessage(message) {
  return Boolean(message.hasMedia || attachmentTypes.has(message.type));
}

export class AttachmentDownloader {
  constructor({
    store,
    source,
    configuration,
    onError = console.error,
    now = Date.now,
    createFileCode = () => randomInt(36 ** 5).toString(36).toUpperCase().padStart(5, "0"),
    wait = (milliseconds) =>
      new Promise((resolve) => setTimeout(resolve, milliseconds)),
  }) {
    this.store = store;
    this.source = source;
    this.configuration = configuration;
    this.onError = onError;
    this.wait = wait;
    this.now = now;
    this.createFileCode = createFileCode;
    this.diagnostics = configuration.diagnostics;
    this.messageCache = new Map();
    this.running = null;
    this.stopping = false;
  }

  receive(message) {
    return this.accept(message);
  }

  receiveImported(message, importId) {
    return this.accept(message, importId);
  }

  accept(message, importId) {
    const groupId = messageGroupId(message);
    const group = this.store.getGroup(groupId);
    if (!group?.enabled || !isAttachmentMessage(message)) return;
    if (
      message.isStatus ||
      !Number.isFinite(message.timestamp) ||
      !(importId
        ? this.store.importAllowsMessage(importId, groupId, message.timestamp)
        : this.store.isEligible(groupId, message.timestamp))
    )
      return;
    const messageId = message.id?._serialized;
    if (!messageId) return;
    const job = importId ? this.store.getHistoryImport(importId) : null;
    const destinationPath = job?.destinationPath || group.destinationPath ||
      ensureSafeDirectory(this.configuration.downloadFolder, group.folderName);
    // Null belongs to legacy accepted jobs; never change their publication path on upgrade.
    const relativeFolder = job ? job.relativeFolder ?? monthForTimestamp(message.timestamp, this.configuration.timeZone) : "";
    const added = this.store.addMessage({ messageId, groupId, sentAt: message.timestamp, destinationPath, relativeFolder });
    this.trace(added ? "queue_accepted" : "message_repeated", { messageId, groupId },
      { trigger: importId ? "history" : "live" });
    if (importId) this.store.linkImportedMessage(importId, messageId);
    if (this.store.getDownload(messageId)?.status === "pending") {
      this.messageCache.set(messageId, message);
    }
    this.kick();
    return this.store.getDownload(messageId);
  }

  kick() {
    if (this.running || this.stopping || !this.source.isReady())
      return this.running;
    // A single worker keeps filesystem writes and duplicate decisions in order.
    let failed = false;
    this.running = this.drain()
      .catch((error) => {
        failed = true;
        this.onError(error);
      })
      .finally(() => {
        this.running = null;
        if (
          !failed &&
          !this.stopping &&
          this.source.isReady() &&
          this.store.nextPendingDownload()
        )
          this.kick();
      });
    return this.running;
  }

  async drain() {
    while (!this.stopping && this.source.isReady()) {
      const entry = this.store.nextPendingDownload();
      if (!entry) return;
      const group = this.store.getGroup(entry.groupId);
      if (!group?.enabled) continue;
      await this.process(entry, group);
    }
  }

  async process(entry, group) {
    const { maximumDownloadAttempts, retryDelaySeconds } = this.configuration;
    for (
      let attempt = entry.attempts + 1;
      attempt <= maximumDownloadAttempts;
      attempt++
    ) {
      if (this.stopping || !this.source.isReady()) return;
      if (!this.store.getGroup(group.groupId)?.enabled) return;
      const sessionVersion = this.source.sessionVersion;
      this.store.updateDownload(entry.messageId, {
        attempts: attempt,
        error: null,
      });
      this.trace("download_attempt", entry, { attempt });
      let phase = "lookup";
      try {
        const cachedMessage = this.messageCache.get(entry.messageId);
        const message =
          attempt === 1 && cachedMessage?.hasMedia
            ? cachedMessage
            : await this.source.getMessage(entry.messageId);
        if (!message)
          throw new Error(
            "The message is no longer available in the linked WhatsApp session.",
          );
        phase = "identity";
        const actualGroupId = messageGroupId(message);
        if (
          actualGroupId !== group.groupId ||
          message.id?._serialized !== entry.messageId
        ) {
          throw new Error(
            "Message identity does not match its configured client group. Download blocked.",
          );
        }
        phase = "sender";
        await this.checkSenderAllowed(message, group.groupId);
        if (this.stopping || !this.source.isReady() || this.source.sessionVersion !== sessionVersion) {
          this.store.updateDownload(entry.messageId, { attempts: attempt - 1 });
          this.messageCache.delete(entry.messageId);
          return;
        }
        if (!this.store.getGroup(group.groupId)?.enabled) {
          this.store.updateDownload(entry.messageId, { attempts: attempt - 1 });
          this.messageCache.delete(entry.messageId);
          return;
        }
        const advertisedBytes = message.rawData?.size ?? message._data?.size;
        if (Number.isFinite(advertisedBytes) && advertisedBytes > this.configuration.maximumFileSizeMegabytes * 1024 * 1024)
          throw new Error("Attachment metadata exceeds the configured size limit. Download was not started.");
        phase = "media";
        const media = await message.downloadMedia();
        if (this.stopping || !this.source.isReady() || this.source.sessionVersion !== sessionVersion) {
          this.store.updateDownload(entry.messageId, {
            attempts: attempt - 1,
            error: "Connection changed or collection stopped. Accepted work was retained for reconnection.",
          });
          this.messageCache.delete(entry.messageId);
          return;
        }
        if (!media?.data)
          throw new Error("WhatsApp has not made this attachment available.");
        // Re-check after network work, since a group may have been paused in the meantime.
        const currentGroup = this.store.getGroup(group.groupId);
        if (!currentGroup?.enabled) {
          this.store.updateDownload(entry.messageId, {
            attempts: attempt - 1,
            error:
              "Group is paused. This accepted attachment will resume when the group is enabled.",
          });
          this.messageCache.delete(entry.messageId);
          return;
        }
        phase = "sender";
        await this.checkSenderAllowed(message, group.groupId);
        if (this.stopping || !this.source.isReady() || this.source.sessionVersion !== sessionVersion) {
          this.store.updateDownload(entry.messageId, { attempts: attempt - 1 });
          this.messageCache.delete(entry.messageId);
          return;
        }
        if (!this.store.getGroup(group.groupId)?.enabled) {
          this.store.updateDownload(entry.messageId, { attempts: attempt - 1 });
          this.messageCache.delete(entry.messageId);
          return;
        }
        phase = "publication";
        this.saveMedia(entry, group, media);
        this.messageCache.delete(entry.messageId);
        return;
      } catch (error) {
        this.trace("download_failed", entry, { phase, code: error?.code || "unknown", errorType: error?.name, attempt });
        this.store.updateDownload(entry.messageId, {
          error: String(error.message ?? error),
        });
        if (this.stopping || !this.source.isReady() || this.source.sessionVersion !== sessionVersion) {
          this.store.updateDownload(entry.messageId, { attempts: attempt - 1 });
          this.messageCache.delete(entry.messageId);
          return;
        }
        const permanentFailure = phase === "identity" || phase === "sender" || phase === "publication" || error.code === "ATTACHMENT_IDENTITY_INVALID";
        if (attempt === maximumDownloadAttempts || permanentFailure) {
          const retryOptions = !permanentFailure && (phase === "lookup" || phase === "media") ? {
              now: this.now(),
              delayMinutes: this.configuration.automaticRetryDelayMinutes ?? 5,
              maximumCycles: this.configuration.maximumAutomaticRetryCycles ?? 8,
            } : null;
          this.store.finishFailedDownload(entry.messageId, retryOptions);
          this.messageCache.delete(entry.messageId);
          return;
        }
        await this.wait(retryDelaySeconds * 1000);
      }
    }
    // A crash after the last attempt can leave a pending entry; make it reviewable.
    this.store.updateDownload(entry.messageId, {
      status: "failed",
      error:
        entry.error ||
        "Download attempt limit reached. Retry from the control panel.",
    });
    this.messageCache.delete(entry.messageId);
  }

  async checkSenderAllowed(message, groupId) {
    if (!this.store.blockedSenderNumbers(groupId).length) return;
    let timer;
    let number = null;
    try {
      number = await Promise.race([
        this.source.resolveSenderPhone
          ? this.source.resolveSenderPhone(message) : messageSenderPhone(message),
        new Promise(resolve => { timer = setTimeout(() => resolve(null), 5000); }),
      ]);
    } catch { /* Unresolved identity stays reviewable before media retrieval. */ }
    finally { clearTimeout(timer); }
    // The operator can change this group's list while identity lookup is pending.
    const blocked = this.store.blockedSenderNumbers(groupId);
    if (!blocked.length) return;
    if (!number)
      throw new Error("Sender number could not be verified for this group's block list. Download held. Retry after WhatsApp resolves the sender or edit Blocked senders.");
    if (blocked.includes(number))
      throw new Error("Download blocked by this group's sender list. Remove the number from Blocked senders before retrying.");
  }

  trace(event, entry, fields = {}) {
    if (!this.diagnostics) return;
    this.diagnostics.record(event, {
      group: this.diagnostics.reference(entry.groupId),
      message: this.diagnostics.reference(entry.messageId), sentAt: entry.sentAt, ...fields,
    });
  }

  saveMedia(entry, group, media) {
    const { downloadFolder, maximumFileSizeMegabytes, timeZone } =
      this.configuration;
    const maximumBytes = maximumFileSizeMegabytes * 1024 * 1024;
    if (typeof media.data !== "string") throw new Error("Attachment data must be base64 text.");
    if (media.filename != null && typeof media.filename !== "string")
      throw new Error("Attachment filename must be text.");
    if (media.mimetype != null && typeof media.mimetype !== "string")
      throw new Error("Attachment MIME type must be text.");
    if (media.data.length > Math.ceil(maximumBytes / 3) * 4)
      throw new Error(
        `Attachment exceeds the ${maximumFileSizeMegabytes} MB file limit.`,
      );
    const padding = media.data.indexOf("=");
    if (media.data.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(media.data) ||
        (padding !== -1 && (padding < media.data.length - 2 || !/^={1,2}$/.test(media.data.slice(padding)))))
      throw new Error("Attachment data contains invalid base64 encoding.");
    const bytes = Buffer.from(media.data, "base64");
    if (!bytes.length)
      throw new Error("WhatsApp returned an empty attachment.");
    if (bytes.length > maximumBytes)
      throw new Error(
        `Attachment exceeds the ${maximumFileSizeMegabytes} MB file limit.`,
      );
    const contentHash = hashBytes(bytes);
    const originalName =
      media.filename ||
      `attachment.${mime.extension(media.mimetype?.split(";")[0]) || "bin"}`;

    const diagnosticFields = this.diagnostics ? {
      content: this.diagnostics.reference(contentHash), name: this.diagnostics.reference(originalName),
      destination: this.diagnostics.reference(entry.destinationPath || groupDestination(group, this.configuration)),
      bytes: bytes.length,
    } : {};
    if (this.store.hasDifferentContentWithName(group.groupId, originalName, contentHash))
      this.trace("same_name_different_bytes", entry, diagnosticFields);

    // Content is checked only within this group, never across clients.
    for (const previous of this.store.contentMatches(
      group.groupId,
      contentHash,
    )) {
      try {
        const expectedRoot = previous.destinationPath || groupDestination(group, this.configuration);
        if (!fs.existsSync(expectedRoot)) {
          this.trace("duplicate_copy_missing", entry, diagnosticFields);
          continue;
        }
        inspectFolder(expectedRoot);
        const savedPath = containedPath(expectedRoot, previous.filePath);
        // Looking for an old duplicate must never recreate its deleted folders.
        if (!fs.existsSync(savedPath)) {
          this.trace("duplicate_copy_missing", entry, diagnosticFields);
          continue;
        }
        inspectFolder(path.dirname(savedPath));
        if (
          !fs.lstatSync(savedPath).isSymbolicLink() &&
          fs.lstatSync(savedPath).isFile() &&
          hashBytes(fs.readFileSync(savedPath)) === contentHash
        ) {
          this.store.updateDownload(entry.messageId, {
            status: "duplicate",
            contentHash,
            filePath: previous.filePath,
            destinationPath: expectedRoot,
            originalName,
            bytes: bytes.length,
            error: null,
          });
          this.trace("duplicate_skipped", entry, { ...diagnosticFields,
            previous: this.diagnostics?.reference(previous.messageId) });
          return;
        }
        this.trace("duplicate_copy_changed", entry, diagnosticFields);
      } catch (error) {
        this.trace("duplicate_copy_unreadable", entry, { ...diagnosticFields, code: error.code || "unknown" });
        if (error.code !== "ENOENT") throw error;
      }
    }

    const relativeFolder = entry.relativeFolder ?? monthForTimestamp(entry.sentAt, timeZone);
    const destinationPath = entry.destinationPath ||
      (group.destinationPath ? inspectFolder(group.destinationPath) :
        ensureSafeDirectory(downloadFolder, group.folderName));
    inspectFolder(destinationPath);
    const publicationFolder = relativeFolder ? ensureSafeDirectory(destinationPath, relativeFolder) : destinationPath;
    const safeName = safeFileName(originalName);
    const extension = path.extname(safeName);
    const stem = path.basename(safeName, extension);
    const legacyName = entry.sentAt + "_" + hashBytes(Buffer.from(entry.messageId)) + "_" + safeName;
    // Retain a name reserved before a retry, including an old-format crash publication.
    let relativeFilePath = entry.filePath;
    if (!relativeFilePath) {
      let fileName = legacyName;
      if (!fs.existsSync(containedPath(publicationFolder, legacyName))) {
        let available = false;
        for (let attempt = 0; attempt < 20; attempt++) {
          const code = this.createFileCode();
          if (!/^[A-Z0-9]{5}$/.test(code)) throw new Error("Invalid attachment filename code.");
          fileName = stem + "_" + code + extension;
          if (!fs.existsSync(containedPath(publicationFolder, fileName))) { available = true; break; }
        }
        if (!available) throw new Error("Could not reserve a unique attachment filename. Retry the download.");
      }
      relativeFilePath = path.join(relativeFolder, fileName);
      // Reserve before publishing so restart recovery keeps exactly this filename.
      this.store.updateDownload(entry.messageId, { filePath: relativeFilePath, originalName });
    }
    const fileName = path.basename(relativeFilePath);
    if (path.normalize(path.join(relativeFolder, fileName)) !== path.normalize(relativeFilePath))
      throw new Error("Reserved attachment path does not match its accepted destination.");
    const filePath = containedPath(publicationFolder, fileName);
    // A reserved name may already exist after a crash. Reuse only the exact bytes.
    if (fs.existsSync(filePath)) {
      if (
        fs.lstatSync(filePath).isSymbolicLink() ||
        hashBytes(fs.readFileSync(filePath)) !== contentHash
      ) {
        throw new Error(
          "A different file already exists at the destination. Nothing was overwritten.",
        );
      }
    } else {
      const temporaryPath = containedPath(
        publicationFolder,
        `.incoming-${randomUUID()}`,
      );
      try {
        const descriptor = fs.openSync(temporaryPath, "wx", 0o600);
        try {
          fs.writeFileSync(descriptor, bytes);
          fs.fsyncSync(descriptor);
        } finally {
          fs.closeSync(descriptor);
        }
        // Mark before publication; the hard link shares the marker stream.
        markAsInternetDownload(temporaryPath);
        // Hard-link publishes the complete file atomically and refuses to overwrite.
        fs.linkSync(temporaryPath, filePath);
      } finally {
        try {
          fs.unlinkSync(temporaryPath);
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
    }
    this.store.updateDownload(entry.messageId, {
      status: "saved",
      contentHash,
      originalName,
      bytes: bytes.length,
      filePath: relativeFilePath,
      destinationPath,
      error: null,
    });
    this.trace("download_saved", entry, diagnosticFields);
  }

  async stop() {
    this.stopping = true;
    await this.running;
  }
}
