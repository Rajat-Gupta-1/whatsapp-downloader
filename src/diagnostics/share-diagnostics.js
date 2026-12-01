import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { inspectFolder } from "../storage/group-folders.js";
import { shareableRecord } from "./diagnostic-log.js";

// Runs in a bounded child process so an unavailable SMB server cannot stall collection.
export function copyDiagnosticLogs(localFolder, sharedFolder, supportId) {
  if (!/^[a-f\d-]{36}$/.test(supportId)) throw new Error("Invalid support identity.");
  inspectFolder(localFolder);
  inspectFolder(sharedFolder, { mustExist: false });
  fs.mkdirSync(sharedFolder, { recursive: true });
  const destination = path.join(sharedFolder, supportId);
  inspectFolder(destination, { mustExist: false });
  fs.mkdirSync(destination, { recursive: true });
  for (const name of ["events.jsonl", "events.1.jsonl", "events.2.jsonl", "events.3.jsonl"]) {
    const source = path.join(localFolder, name);
    if (!fs.existsSync(source)) continue;
    const entry = fs.lstatSync(source);
    if (!entry.isFile() || entry.isSymbolicLink() || entry.size > 2 * 1024 * 1024)
      throw new Error("Invalid diagnostic source.");
    const target = path.join(destination, name);
    const temporary = target + ".incoming";
    for (const file of [target, temporary]) {
      if (fs.existsSync(file) && (!fs.lstatSync(file).isFile() || fs.lstatSync(file).isSymbolicLink()))
        throw new Error("Invalid diagnostic destination.");
    }
    const bytes = fs.readFileSync(source);
    const lines = bytes.subarray(0, bytes.lastIndexOf(10) + 1).toString("utf8").split("\n").filter(Boolean);
    const sanitized = lines.map(line => JSON.stringify(shareableRecord(JSON.parse(line), supportId))).join("\n");
    fs.writeFileSync(temporary, sanitized ? sanitized + "\n" : "");
    fs.renameSync(temporary, target);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { copyDiagnosticLogs(...process.argv.slice(2)); }
  catch { process.exitCode = 1; }
}
