import fs from "node:fs";
import path from "node:path";

export function safeFileName(value, fallback = "attachment") {
  let name = String(value ?? "")
    .normalize("NFKC")
    .split(/[\\/]/)
    .pop()
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();
  if (!name || /^\.+$/.test(name)) name = fallback;
  if (/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(name))
    name = `_${name}`;
  const extension = path.extname(name).slice(0, 20);
  return name.length > 100
    ? `${path.basename(name, path.extname(name)).slice(0, 80)}${extension}`
    : name;
}

export function validateGroupId(groupId) {
  if (
    typeof groupId !== "string" ||
    !/^\d+(?:-\d+)?@g\.us$/.test(groupId) ||
    groupId.length > 80
  ) {
    throw new Error("A valid WhatsApp group ID is required.");
  }
  return groupId;
}

export function groupFolderName(clientName, groupId) {
  validateGroupId(groupId);
  // The full ID guarantees that similarly named clients never share a folder.
  return `${safeFileName(clientName).slice(0, 50)}__${groupId.replace("@g.us", "")}`;
}

export function containedPath(root, ...parts) {
  const destination = path.resolve(root, ...parts);
  const relative = path.relative(path.resolve(root), destination);
  if (
    !relative ||
    relative.startsWith(`..${path.sep}`) ||
    relative === ".." ||
    path.isAbsolute(relative)
  ) {
    throw new Error(
      "The destination must remain inside the configured download folder.",
    );
  }
  return destination;
}

export function ensureSafeDirectory(root, ...parts) {
  const destination = containedPath(root, ...parts);
  fs.mkdirSync(root, { recursive: true });
  let current = path.resolve(root);
  // Reject links/junctions within the managed tree: they could redirect one client into another.
  for (const component of path.relative(current, destination).split(path.sep)) {
    current = path.join(current, component);
    try {
      fs.mkdirSync(current);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    const entry = fs.lstatSync(current);
    if (entry.isSymbolicLink() || !entry.isDirectory()) {
      throw new Error(`Unsafe destination folder: ${current}`);
    }
  }
  return destination;
}

export function monthForTimestamp(timestamp, timeZone) {
  const parts = new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "2-digit",
    timeZone,
  }).formatToParts(new Date(timestamp * 1000));
  return `${parts.find((part) => part.type === "year").value}-${parts.find((part) => part.type === "month").value}`;
}
