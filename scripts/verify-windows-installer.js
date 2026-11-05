import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { createStartupRegistry } from "../src/windows/windows-startup.js";

const run = promisify(execFile);
const project = path.resolve(import.meta.dirname, "..");
if (!process.argv.includes("--isolated-identity"))
  throw new Error("Installer verification requires --isolated-identity and a QA verification build. The regular staff installer must not be installed by automated tests.");
const desktopPilot = process.argv.includes("--desktop-pilot");
const brandingOnly = process.argv.includes("--branding-only");
if (brandingOnly && !desktopPilot) throw new Error("Branding verification requires the desktop pilot identity.");
const packageVersion = JSON.parse(fs.readFileSync(path.join(project, desktopPilot ? "pilot/package.json" : "package.json"), "utf8")).version;
const installerArgument = process.argv.slice(2).find(argument => !["--isolated-identity", "--desktop-pilot", "--branding-only"].includes(argument));
const installer = path.resolve(installerArgument ?? path.join(project, `.build/verification-installers/WhatsappDownloader-Setup-${packageVersion}-x64-verification.exe`));
if (!path.basename(installer).endsWith("-verification.exe"))
  throw new Error("Select the QA verification installer, not the regular staff installer.");
const displayName = desktopPilot ? "Whatsapp downloader Desktop pilot QA" : "Whatsapp downloader QA";
const appGuid = desktopPilot ? "{9530B20B-529B-47D5-BF57-8AA25F93862E}" : "{B642BF11-2779-4975-A934-5EF1BB82C183}";
const registryKey = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" + appGuid + "_is1";
try {
  await run("reg.exe", ["query", registryKey], { windowsHide: true });
  throw new Error("An installed inbox is already registered. Use a separate Windows test account.");
} catch (error) {
  if (error.code !== 1) throw error;
}
const shortcutFolder = path.join(process.env.APPDATA, "Microsoft/Windows/Start Menu/Programs");
const shortcuts = [`${displayName}.lnk`]
  .map((name) => path.join(shortcutFolder, name));
if (shortcuts.some((file) => fs.existsSync(file)))
  throw new Error("Existing inbox shortcuts must not be changed by this isolated test.");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-installer-"));
const application = path.join(root, "Program files with spaces");
const dataRoot = path.join(root, "Operator data with spaces");
let child;
let childExit;
let desktopRequest;
const report = { startedAt: new Date().toISOString(), temporaryRoot: root, realAccountUsed: false, isolatedIdentity: true };
const startupFixtureKey = desktopPilot ? "Software\\ClientInvoiceInboxTests\\Startup-" + randomUUID() : null;
const desktopData = path.join(root, "Desktop operator localappdata");
const desktopLock = path.join(desktopData, "WhatsappDownloaderPilot/.local/instance.lock");

async function stopDesktop() {
  if (!desktopRequest) return;
  try { await desktopRequest("app/stop", { confirm: true }); }
  catch { /* The collector may already have stopped. */ }
  for (let attempt = 0; attempt < 60 && fs.existsSync(desktopLock); attempt++)
    await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(fs.existsSync(desktopLock), false, "The isolated desktop collector must stop.");
  desktopRequest = null;
}

async function verifyDesktopLauncher(enabled) {
  const environment = { ...process.env, LOCALAPPDATA: desktopData,
    INBOX_STARTUP_FIXTURE_KEY: startupFixtureKey, PATH: path.join(process.env.SystemRoot, "System32") };
  await run(path.join(application, "StandaloneLauncher.exe"), ["--background"], { env: environment, windowsHide: true, timeout: 30000 });
  if (!enabled) {
    assert.equal(fs.existsSync(desktopLock), false);
    report.desktopBackgroundOptOutHonored = true;
    return;
  }
  const url = "http://127.0.0.1:3220";
  const page = await fetch(url);
  assert.equal(page.headers.get("x-inbox-edition"), "standalone-pilot");
  const token = (await page.text()).match(/name="inbox-token" content="([a-f0-9]+)"/)[1];
  desktopRequest = async (route, body) => {
    const response = await fetch(url + "/api/" + route, {
      method: body === undefined ? "GET" : "POST",
      headers: { "x-inbox-token": token, origin: url, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(3000),
    });
    assert.ok(response.ok);
    return response.json();
  };
  const initial = await desktopRequest("state");
  assert.equal(fs.realpathSync.native(initial.downloadFolder).toLowerCase(),
    fs.realpathSync.native(path.join(desktopData, "WhatsappDownloaderPilot/downloads")).toLowerCase());
  assert.equal(initial.connection.state, "disconnected");
  assert.equal(initial.windowsStartup.registered, true);
  const processId = fs.readFileSync(desktopLock, "utf8");
  await run(path.join(application, "StandaloneLauncher.exe"), ["--verify"], { env: environment, windowsHide: true, timeout: 40000 });
  assert.equal(fs.readFileSync(desktopLock, "utf8"), processId);
  await desktopRequest("connect", {});
  let reachedQr = false;
  for (let attempt = 0; attempt < 90; attempt++) {
    const state = await desktopRequest("state");
    if (state.connection.state === "qr") { reachedQr = true; break; }
    if (["error", "linkRequired"].includes(state.connection.state)) throw new Error(state.connection.detail);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.ok(reachedQr, "The installed direct socket must reach QR.");
  await stopDesktop();
  report.desktopQuietStartupWindowAndQrPassed = true;
}

async function verifyDesktopStartup(enabled) {
  const executablePath = path.join(application, "runtime/WindowsStartupEntry.exe");
  const registry = createStartupRegistry({ executablePath, desktopPilot: true, fixtureKey: startupFixtureKey });
  await run(path.join(application, "runtime/node.exe"), [
    path.join(application, "src/main.js"), "--standalone-pilot", "--configure-startup", "--startup-fixture-key", startupFixtureKey,
  ], { windowsHide: true, timeout: 15000, env: { ...process.env, LOCALAPPDATA: desktopData } });
  const value = await registry.read();
  assert.equal(value, enabled ? '"' + path.join(application, "StandaloneLauncher.exe") + '" --background' : null);
  const preference = JSON.parse(fs.readFileSync(path.join(desktopData, "WhatsappDownloaderPilot/.local/startup-preferences.json"), "utf8"));
  assert.equal(preference.enabled, enabled);
  report[enabled ? "desktopStartupConsentAppliedInFixture" : "desktopStartupOptOutAppliedInFixture"] = true;
}

async function setup(name, destination = application) {
  await run(installer, ["/CURRENTUSER", "/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART", "/NOICONS",
    `/TASKS=${name === "install" ? "backgroundstartup" : ""}`, `/DIR=${destination}`, `/LOG=${path.join(root, `${name}.log`)}`],
  { windowsHide: true, timeout: 120000 });
}

async function startDemo() {
  const reservation = net.createServer();
  await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
  const port = reservation.address().port;
  await new Promise((resolve) => reservation.close(resolve));
  fs.mkdirSync(dataRoot, { recursive: true });
  const settingsPath = path.join(dataRoot, "config.json");
  const settings = JSON.parse(fs.readFileSync(fs.existsSync(settingsPath) ? settingsPath :
    path.join(application, "config/default-settings.json"), "utf8"));
  settings.port = port - 1;
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  const mainFile = path.join(application, "src/main.js");
  const script = `process.argv = [process.execPath, ${JSON.stringify(mainFile)}, '--demo', '--no-open', '--data-root', ${JSON.stringify(dataRoot)}];
    await import(${JSON.stringify(pathToFileURL(mainFile).href)});
    process.stdin.setEncoding('utf8'); process.stdin.on('data', value => {
      if (value.trim() === 'stop') { process.emit('SIGINT'); process.stdin.destroy(); }
    });`;
  // Only the installed runtime is invoked; global Node/npm/Codex are not needed.
  const environment = { ...process.env, PATH: path.join(process.env.SystemRoot, "System32") };
  for (const key of Object.keys(environment))
    if (key.startsWith("CODEX") || key === "NODE_PATH" || key === "NODE_OPTIONS") delete environment[key];
  child = spawn(path.join(application, "runtime/node.exe"), ["--input-type=module", "-e", script],
    { cwd: application, env: environment, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
  childExit = new Promise((resolve, reject) => {
    child.once("exit", (code) => resolve(code));
    child.once("error", reject);
  });
  const log = fs.createWriteStream(path.join(root, "application.log"), { flags: "a" });
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  child.once("close", () => log.end());
  const url = `http://127.0.0.1:${port}`;
  let html;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { html = await (await fetch(url)).text(); break; } catch {}
    if (child.exitCode !== null) throw new Error("Installed demo exited during startup.");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.ok(html, "Installed control panel did not start.");
  const token = html.match(/name="inbox-token" content="([a-f0-9]+)"/)[1];
  return async function request(route, body) {
    const response = await fetch(`${url}/api/${route}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "X-Inbox-Token": token, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    assert.ok(response.ok, `Installed API request failed: ${route}`);
    return response.json();
  };
}

async function stopDemo() {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  child.stdin.write("stop\n");
  const timer = setTimeout(() => child.kill(), 10000);
  try { assert.equal(await childExit, 0); }
  finally { clearTimeout(timer); }
}

let installCompleted = false;
try {
  await setup("install");
  installCompleted = true;
  assert.match(fs.readFileSync(path.join(root, "install.log"), "utf8"), /No existing installation record/);
  report.freshInstallWithoutRecordPassed = true;
  const initialChoice = JSON.parse(fs.readFileSync(path.join(application,"config/startup-choice.json"),"utf8"));
  assert.equal(initialChoice.enabled,true); assert.equal(typeof initialChoice.revision,"string");
  report.setupBackgroundPermissionRecorded = true;
  assert.ok(shortcuts.every((file) => fs.existsSync(file)));
  const manifest = JSON.parse(fs.readFileSync(path.join(application, "BUILD_MANIFEST.json"), "utf8"));
  for (const entry of manifest.files) {
    const digest = createHash("sha256").update(fs.readFileSync(path.join(application, entry.path))).digest("hex");
    assert.equal(digest, entry.sha256, `Installed payload differs: ${entry.path}`);
  }
  report.installPassed = true;
  report.installedFilesVerified = manifest.files.length;
  if (desktopPilot) {
    fs.mkdirSync(desktopData, { recursive: true });
    await verifyDesktopStartup(true);
    if (!brandingOnly) await verifyDesktopLauncher(true);
  }
  let request = await startDemo();
  await assert.rejects(() => setup("blocked-running-upgrade"), error => Number.isInteger(error.code) && error.code > 0);
  report.runningUpgradeBlocked = true;
  assert.equal((await request("state")).groups.length, 0);
  await request("connect", {});
  const { groups } = await request("groups/refresh", {});
  const selectedFolder = path.join(root, "Selected client folder");
  fs.mkdirSync(selectedFolder);
  await request("groups/save", { groupId: groups[0].groupId, clientName: "Installer sample", enabled: true, folderPath: selectedFolder });
  await request("demo/send", { groupId: groups[0].groupId });
  let state;
  for (let attempt = 0; attempt < 100; attempt++) {
    state = await request("state");
    if (state.summary.saved === 1) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(state.summary.saved, 1);
  const saved = state.downloads.find((entry) => entry.status === "saved");
  const file = path.join(saved.destinationPath, saved.filePath);
  const expectedHash = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  await stopDemo();
  report.bundledStartupPassed = true;
  await assert.rejects(() => setup("blocked-location-change", path.join(root, "Different program folder")), error => Number.isInteger(error.code) && error.code > 0);
  assert.match(fs.readFileSync(path.join(root, "blocked-location-change.log"), "utf8"), /To change the program location/);
  assert.equal(fs.existsSync(path.join(root, "Different program folder", "runtime/node.exe")), false);
  report.actualLocationChangeBlocked = true;
  const settingsPath = path.join(dataRoot, "config.json");
  const settings = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
  settings.maximumDownloadAttempts = 7;
  fs.writeFileSync(settingsPath, JSON.stringify(settings));
  await setup("upgrade");
  const updatedChoice = JSON.parse(fs.readFileSync(path.join(application,"config/startup-choice.json"),"utf8"));
  assert.equal(updatedChoice.enabled,false); assert.notEqual(updatedChoice.revision,initialChoice.revision);
  report.setupBackgroundOptOutRecorded = true;
  if (desktopPilot) {
    await verifyDesktopStartup(false);
    if (!brandingOnly) await verifyDesktopLauncher(false);
  }
  assert.equal(JSON.parse(fs.readFileSync(settingsPath, "utf8")).maximumDownloadAttempts, 7);
  request = await startDemo();
  state = await request("state");
  assert.equal(state.groups.length, 1);
  assert.equal(state.summary.saved, 1);
  assert.equal(createHash("sha256").update(fs.readFileSync(file)).digest("hex"), expectedHash);
  await stopDemo();
  report.upgradePreservesData = true;
  await run(path.join(application, "unins000.exe"), ["/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART",
    `/LOG=${path.join(root, "uninstall.log")}`], { windowsHide: true, timeout: 120000 });
  installCompleted = false;
  assert.equal(fs.existsSync(path.join(application, "runtime/node.exe")), false);
  assert.ok(shortcuts.every((file) => !fs.existsSync(file)));
  assert.equal(createHash("sha256").update(fs.readFileSync(file)).digest("hex"), expectedHash);
  const database = new DatabaseSync(path.join(dataRoot, ".demo/inbox.sqlite"), { readOnly: true });
  try {
    assert.equal(database.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
    assert.equal(database.prepare("SELECT COUNT(*) AS total FROM downloads").get().total, 1);
  } finally { database.close(); }
  report.uninstallPreservesData = true;
  report.finalStatus = "passed on current Windows computer; clean second-PC verification pending";
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  try { await stopDesktop(); }
  catch (error) { report.cleanupFailure = error.message; }
  try { await stopDemo(); }
  catch (error) { report.cleanupFailure = error.message; }
  try {
    if (installCompleted && fs.existsSync(path.join(application, "unins000.exe"))) {
      await run(path.join(application, "unins000.exe"), ["/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART"],
        { windowsHide: true, timeout: 120000 });
    }
  } catch (error) { report.cleanupFailure = error.message; }
  report.finishedAt = new Date().toISOString();
  if (startupFixtureKey) {
    try {
      await run("reg.exe", ["DELETE", "HKCU\\" + startupFixtureKey, "/f"], { windowsHide: true });
    } catch (error) {
      if (error.code !== 1) report.cleanupFailure = "Disposable startup fixture cleanup failed.";
    }
  }
  fs.mkdirSync(path.join(project, "test-results"), { recursive: true });
  fs.writeFileSync(path.join(project, desktopPilot ? "test-results/desktop-distribution-lifecycle.json" : "test-results/distribution-lifecycle.json"), JSON.stringify(report, null, 2));
}
if (report.cleanupFailure) throw new Error(`Installer test cleanup failed: ${report.cleanupFailure}`);
console.log(JSON.stringify(report, null, 2));
