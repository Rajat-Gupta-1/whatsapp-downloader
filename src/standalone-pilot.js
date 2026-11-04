import path from "node:path";
import fs from "node:fs";
import { inspectFolder } from "./storage/group-folders.js";

export const pilotPort = 3220;

export function standalonePilotRoot() {
  if (process.platform !== "win32" || !process.env.LOCALAPPDATA)
    throw new Error("The standalone pilot requires Windows.");
  const parent = inspectFolder(process.env.LOCALAPPDATA);
  const root = path.join(parent, "WhatsappDownloaderPilot");
  fs.mkdirSync(root, { recursive: true });
  return inspectFolder(root);
}
