import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { safeFileName } from "../storage/safe-paths.js";

export function userDownloadsFolder({ execute = execFileSync, environment = process.env, home = os.homedir() } = {}) {
  try {
    // Read the user's redirected Downloads location; never change the registry.
    const result = execute("reg.exe", ["query",
      "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders",
      "/v", "{374DE290-123F-4565-9164-39C4925E467B}"], {
      windowsHide: true, encoding: "utf8", timeout: 5000,
    });
    const value = result.match(/REG_(?:EXPAND_)?SZ\s+([^\r\n]+)/)?.[1].trim();
    if (value) {
      const expanded = value.replace(/%([^%]+)%/g, (match, name) =>
        Object.entries(environment).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1] || match);
      if (!expanded.includes("%") && path.isAbsolute(expanded)) return path.resolve(expanded);
    }
  } catch { /* Standard Downloads is the fallback when no redirected path is readable. */ }
  return path.join(environment.USERPROFILE || home, "Downloads");
}

export function suggestedClientFolder(configuration, clientName) {
  if (!configuration.suggestedClientFolderRoot) throw new Error("Choose an existing client folder.");
  if (typeof clientName !== "string" || !clientName.trim() || clientName.length > 100)
    throw new Error("Enter a client name between 1 and 100 characters.");
  return path.join(configuration.suggestedClientFolderRoot, safeFileName(clientName));
}
