import { messageGroupId } from "./message-identity.js";

export async function fetchAvailableHistory(chat, { groupId, since, limit }) {
  if (!chat?.isGroup || chat.id?._serialized !== groupId)
    throw new Error(
      "History chat identity does not match the configured group.",
    );
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 20000 ||
    !Number.isFinite(since)
  )
    throw new Error("Invalid bounded history request.");
  let requested = Math.min(200, limit);
  let previousSignature = "";
  while (true) {
    const messages = await chat.fetchMessages({ limit: requested });
    if (!Array.isArray(messages) || messages.length > requested)
      throw new Error("WhatsApp returned an invalid history window.");
    for (const message of messages) {
      if (
        messageGroupId(message) !== groupId ||
        !message.id?._serialized ||
        !Number.isFinite(message.timestamp)
      ) {
        throw new Error(
          "History contains a message with an invalid group identity or timestamp.",
        );
      }
    }
    messages.sort(
      (first, second) =>
        first.timestamp - second.timestamp ||
        first.id._serialized.localeCompare(second.id._serialized),
    );
    const oldest = messages[0];
    if (oldest && oldest.timestamp < since)
      return {
        messages,
        boundaryReached: true,
        detail:
          "The exposed message window crosses the requested lower boundary. Deleted or unavailable messages cannot be guaranteed.",
      };
    const signature = `${messages.length}:${oldest?.id._serialized ?? ""}`;
    if (
      !messages.length ||
      messages.length < requested ||
      signature === previousSignature ||
      requested === limit
    ) {
      return {
        messages,
        boundaryReached: false,
        detail:
          requested === limit && messages.length === requested
            ? `History check reached the ${limit}-message limit before the monitoring boundary. Increase the configured limit if appropriate and check again.`
            : "Available WhatsApp history does not reach the requested monitoring boundary. Eligible files that were exposed have still been queued.",
      };
    }
    previousSignature = signature;
    requested = Math.min(requested * 2, limit);
  }
}
