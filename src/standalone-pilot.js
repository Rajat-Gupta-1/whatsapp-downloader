import path from "node:path";
import fs from "node:fs";
import { inspectFolder } from "./storage/group-folders.js";

export const pilotPort = 3220;

export function standalonePilotRoot() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA)
    throw new Error("Whatsapp downloader Desktop requires Windows.");
  const parent = inspectFolder(process.env.LOCALAPPDATA);
  // Keep the original on-disk name so installed updates reuse the same operator data.
  const root = path.join(parent, "WhatsappDownloaderPilot");
  fs.mkdirSync(root, { recursive: true });
  return inspectFolder(root);
}
