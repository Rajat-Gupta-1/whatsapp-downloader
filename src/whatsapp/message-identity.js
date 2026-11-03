// Normalize only detached Node-side values. Never change WhatsApp's live models.
export function messageGroupId(message) {
  return message.fromMe ? message.to : message.from;
}

export function serializedIdentifier(identifier) {
  if (typeof identifier === "string") return identifier;
  if (!identifier || typeof identifier !== "object") return undefined;
  const legacy = identifier._serialized;
  const current = identifier.$1;
  if (
    typeof legacy === "string" &&
    typeof current === "string" &&
    legacy !== current
  )
    throw new Error("WhatsApp returned conflicting serialized identifiers.");
  if (typeof legacy === "string") return legacy;
  return typeof current === "string" ? current : undefined;
}

export function normalizeMessageIdentity(message) {
  if (!message) return message;
  const messageId = serializedIdentifier(message.id);
  if (messageId) message.id = { ...message.id, _serialized: messageId };
  // Older library constructors can lose object-shaped address values.
  for (const direction of ["from", "to"]) {
    message[direction] =
      serializedIdentifier(message[direction]) ??
      serializedIdentifier(message._data?.[direction]);
  }
  return message;
}
