import whatsapp from "whatsapp-web.js";
import { validateGroupId } from "../storage/safe-paths.js";
import { messageGroupId, normalizeMessageIdentity } from "./message-identity.js";

const preparedMedia = Symbol("preparedMedia");

// Narrow fallback for upstream's minified MIME-type error. Downloads still use
// WhatsApp's own manager; no browser models/prototypes or vendor files change.
export async function downloadWithDeclaredType({ messageId, groupId }) {
  const collections = window.require("WAWebCollections");
  const message =
    collections.Msg.get(messageId) ||
    (await collections.Msg.getMessagesById([messageId]))?.messages?.[0];
  if (!message) return null;
  const identifier = (value) => {
    if (typeof value === "string") return value;
    const legacy = value?._serialized;
    const current = value?.$1;
    if (
      typeof legacy === "string" &&
      typeof current === "string" &&
      legacy !== current
    )
      throw new Error("Conflicting attachment identity.");
    return typeof legacy === "string" ? legacy : current;
  };
  const actualGroup = identifier(message.id.fromMe ? message.to : message.from);
  if (identifier(message.id) !== messageId || actualGroup !== groupId)
    throw new Error("Attachment identity does not match its configured client group.");
  if (!message.mediaData || message.mediaData.mediaStage === "REUPLOADING")
    return null;
  if (message.mediaData.mediaStage?.includes("ERROR")) return null;
  if (
    typeof message.mimetype !== "string" ||
    !message.mimetype ||
    !message.directPath
  )
    throw new Error("WhatsApp did not expose the attachment type or download path.");
  const mockQpl = {
    addAnnotations() {
      return this;
    },
    addPoint() {
      return this;
    },
  };
  try {
    const bytes = await window
      .require("WAWebDownloadManager")
      .downloadManager.downloadAndMaybeDecrypt({
        directPath: message.directPath,
        encFilehash: message.encFilehash,
        filehash: message.filehash,
        mediaKey: message.mediaKey,
        mediaKeyTimestamp: message.mediaKeyTimestamp,
        type: message.type,
        mimetype: message.mimetype,
        signal: new AbortController().signal,
        downloadQpl: mockQpl,
      });
    return {
      data: await window.WWebJS.arrayBufferToBase64Async(bytes),
      mimetype: message.mimetype,
      filename: message.filename,
      filesize: message.size,
    };
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export function prepareAttachmentMessage(message) {
  normalizeMessageIdentity(message);
  if (!message || message[preparedMedia]) return message;
  const originalDownload = message.downloadMedia.bind(message);
  message.downloadMedia = async () => {
    try {
      return await originalDownload();
    } catch (error) {
      if (!/^t(?:: t)?$/.test(String(error.message))) throw error;
      const groupId = validateGroupId(messageGroupId(message));
      let media;
      try {
        media = await message.client.pupPage.evaluate(
          downloadWithDeclaredType,
          { messageId: message.id._serialized, groupId },
        );
      } catch (fallbackError) {
        // Browser exception serialization does not preserve custom error codes.
        // Recognize only these explicit defensive checks, conservatively blocking retries.
        if (String(fallbackError.message).includes("Conflicting attachment identity.") ||
            String(fallbackError.message).includes("Attachment identity does not match its configured client group."))
          fallbackError.code = "ATTACHMENT_IDENTITY_INVALID";
        throw fallbackError;
      }
      return media
        ? new whatsapp.MessageMedia(
            media.mimetype,
            media.data,
            media.filename,
            media.filesize,
          )
        : undefined;
    }
  };
  Object.defineProperty(message, preparedMedia, { value: true });
  return message;
}
