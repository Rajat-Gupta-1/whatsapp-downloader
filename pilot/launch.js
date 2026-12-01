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
  const option = process.argv[2];
  if (process.argv.length > 3 || option && !["--verify", "--background", "--configure-startup"].includes(option))
    throw new Error("Unknown desktop launch argument.");
  const verify = option === "--verify";
  const background = option === "--background";
  const fixtureKey = process.env.INBOX_STARTUP_FIXTURE_KEY;
  if (fixtureKey && !/^Software\\ClientInvoiceInboxTests\\Startup-[a-f\d-]{36}$/i.test(fixtureKey))
    throw new Error("Only a disposable startup registry fixture is supported.");
  const fixtureArguments = fixtureKey ? ["--startup-fixture-key", fixtureKey] : [];
  const root = standalonePilotRoot();
  if (option === "--configure-startup") {
    const setup = spawn(process.execPath, [path.join(projectFolder, "src", "main.js"), "--standalone-pilot", "--configure-startup", ...fixtureArguments], { windowsHide: true, stdio: "ignore" });
    process.exitCode = await new Promise((resolve, reject) => {
      setup.once("error", reject);
      setup.once("exit", code => resolve(code ?? 1));
    });
    return;
  }
  if (background) {
    try {
      const preference = JSON.parse(fs.readFileSync(path.join(root, ".local", "startup-preferences.json"), "utf8"));
      if (preference.enabled !== true) return;
    } catch { return; }
  }
  const installedWindow = path.join(projectFolder, "runtime", "DesktopWindow.exe");
  const window = fs.existsSync(installedWindow) ? installedWindow : path.join(projectFolder, ".build", "desktop-pilot", "DesktopWindow.exe");
  if (!fs.existsSync(window)) throw new Error("Run setup to install the desktop window.");
  const profile = path.join(root, "dashboard");
  if (!background) {
    fs.mkdirSync(profile, { recursive: true });
    inspectFolder(profile);
  }
  if (!await pilotIsRunning()) {
    const collector = spawn(process.execPath, [path.join(projectFolder, "src", "main.js"), "--standalone-pilot", ...(background ? ["--background"] : []), ...fixtureArguments], {
      detached: true, windowsHide: true, stdio: "ignore",
    });
    collector.on("error", () => {});
    collector.unref();
    for (let attempt = 0; attempt < 40; attempt++) {
      if (await pilotIsRunning()) break;
      if (attempt === 39) throw new Error("The desktop collector did not start. Check that port 3220 is available and setup completed.");
      await delay(250);
    }
  }
  if (background) return;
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
