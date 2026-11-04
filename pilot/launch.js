import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { projectFolder } from "../src/configuration.js";
import { standalonePilotRoot, pilotPort } from "../src/standalone-pilot.js";
import { inspectFolder } from "../src/storage/group-folders.js";

async function pilotIsRunning() {
  let response;
  try { response = await fetch(`http://127.0.0.1:${pilotPort}/`, { signal: AbortSignal.timeout(1000), redirect: "error" }); }
  catch { return false; }
  await response.body?.cancel();
  if (!response.ok || response.headers.get("x-inbox-edition") !== "standalone-pilot")
    throw new Error(`Port ${pilotPort} is in use by another application.`);
  return true;
}

async function launch() {
  const verify = process.argv.length === 3 && process.argv[2] === "--verify";
  if (process.argv.length !== 2 && !verify) throw new Error("Unknown desktop launch argument.");
  const root = standalonePilotRoot();
  const window = path.join(projectFolder, ".build", "desktop-pilot", "DesktopWindow.exe");
  if (!fs.existsSync(window)) throw new Error("Build the desktop pilot before opening it.");
  const profile = path.join(root, "dashboard");
  fs.mkdirSync(profile, { recursive: true });
  inspectFolder(profile);
  if (!await pilotIsRunning()) {
    const collector = spawn(process.execPath, [path.join(projectFolder, "src", "main.js"), "--standalone-pilot"], {
      detached: true, windowsHide: true, stdio: "ignore",
    });
    collector.on("error", () => {});
    collector.unref();
    for (let attempt = 0; attempt < 40; attempt++) {
      if (await pilotIsRunning()) break;
      if (attempt === 39) throw new Error("The pilot collector did not start. Check port 3220 and the pilot dependencies.");
      await delay(250);
    }
  }
  const desktop = spawn(window, [profile, ...(verify ? ["--verify"] : [])], { stdio: "ignore" });
  process.exitCode = await new Promise((resolve, reject) => {
    desktop.once("error", reject);
    desktop.once("exit", code => resolve(code ?? 1));
  });
}

launch().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
