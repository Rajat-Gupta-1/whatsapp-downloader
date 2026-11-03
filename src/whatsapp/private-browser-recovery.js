import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execute = promisify(execFile);
export async function recoverPrivateBrowser(configuration, signal) {
  if (process.platform !== "win32") return;
  const helper = path.resolve(import.meta.dirname, "../../runtime/AppBrowserRecovery.exe");
  const profile = path.join(configuration.stateFolder, "session", "session");
  if (!fs.existsSync(helper) || !fs.existsSync(profile)) return;
  let stdout;
  try {
    ({ stdout } = await execute(helper, [Buffer.from(profile, "utf8").toString("base64")],
      { windowsHide: true, timeout: 15000, signal }));
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("The saved downloader browser could not be checked safely. Stop the other downloader copy or restart Windows, then retry. No login files were removed.");
  }
  const result = JSON.parse(stdout);
  if (result.active) throw new Error("Another downloader is using this saved WhatsApp login. Stop that copy, then retry Connect WhatsApp.");
}
