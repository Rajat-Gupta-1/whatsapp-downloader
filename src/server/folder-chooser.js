import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { folderDialogSource } from "./windows-folder-dialog.js";

const execute = promisify(execFile);
const preparations = new Map();
const programRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function prepareFolderPicker(configuration, { outputExecutable, rebuild = false } = {}) {
  if (process.platform !== "win32") return Promise.reject(new Error("Paste a local folder path on this operating system."));
  const bundled = path.join(programRoot, "runtime", "ClientFolderPicker.exe");
  if (!outputExecutable && fs.existsSync(bundled)) return Promise.resolve(bundled);
  const sourceHash = createHash("sha256").update(folderDialogSource).digest("hex").slice(0, 16);
  const executable = outputExecutable || path.join(configuration.stateFolder, "tools", "folder-picker-" + sourceHash + ".exe");
  if (rebuild) preparations.delete(executable);
  if (!preparations.has(executable)) {
    const task = (async () => {
      if (!rebuild && fs.existsSync(executable)) return executable;
      fs.mkdirSync(path.dirname(executable), { recursive: true });
      const sourcePath = path.join(path.dirname(executable), "picker-" + randomUUID() + ".cs");
      const compiler = path.join(process.env.SystemRoot || "C:/Windows", "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe");
      const temporaryExecutable = path.join(path.dirname(executable), "picker-" + randomUUID() + ".exe");
      fs.writeFileSync(sourcePath, folderDialogSource, { flag: "wx" });
      try {
        await execute(compiler, ["/nologo", "/target:exe", "/out:" + temporaryExecutable, sourcePath], {
          windowsHide: true, timeout: 60000, maxBuffer: 65536,
        });
        const verified = await execute(temporaryExecutable, ["--verify"], { windowsHide: true, timeout: 10000 });
        if (verified.stdout.trim() !== "ready") throw new Error("Folder picker verification failed.");
        fs.renameSync(temporaryExecutable, executable);
      } finally {
        fs.unlinkSync(sourcePath);
        if (fs.existsSync(temporaryExecutable)) fs.unlinkSync(temporaryExecutable);
      }
      return executable;
    })();
    preparations.set(executable, task);
    task.catch(() => preparations.delete(executable));
  }
  return preparations.get(executable);
}

export async function chooseClientFolder(configuration) {
  const executable = await prepareFolderPicker(configuration);
  const { stdout } = await execute(executable, [], {
    windowsHide: true, timeout: 300000, maxBuffer: 16384, encoding: "utf8",
  });
  return stdout.trim() || null;
}
