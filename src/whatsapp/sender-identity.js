// Phone-number JIDs and opaque WhatsApp LIDs must never be treated interchangeably.
export function phoneNumberFromJid(identifier) {
  if (typeof identifier !== "string") return null;
  return identifier.match(/^([1-9]\d{6,14})(?::\d+)?@(?:s\.whatsapp\.net|c\.us)$/)?.[1] || null;
}

export function normalizeBlockedNumbers(numbers) {
  if (!Array.isArray(numbers) || numbers.length > 100)
    throw new Error("Enter up to 100 phone numbers for this group.");
  return [...new Set(numbers.map(number => {
    if (typeof number !== "string" || number.length > 40 || !/^\+?[\d ()-]+$/.test(number.trim()))
      throw new Error("Enter phone numbers with country codes, such as +91 98765 43210.");
    const digits = number.trim().replace(/^\+/, "").replace(/[ ()-]/g, "");
    if (!/^[1-9]\d{6,14}$/.test(digits))
      throw new Error("Use 7 to 15 digits including the country code, without a leading zero.");
    return digits;
  }))].sort();
}

export function messageSenderPhone(message) {
  return phoneNumberFromJid(message.author);
}
