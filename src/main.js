import path from "node:path";
import fs from "node:fs";
import { execFile } from "node:child_process";
import { readConfiguration, projectFolder } from "./configuration.js";
import { DownloadStore } from "./storage/download-store.js";
import { AttachmentDownloader } from "./services/attachment-downloader.js";
import { HistoryRecovery } from "./services/history-recovery.js";
import { DemoConnection } from "./whatsapp/demo-connection.js";
import { createControlServer } from "./server/control-server.js";
import { readStartupOptions } from "./startup-options.js";
import { prepareFolderPicker } from "./server/folder-chooser.js";
import { HistoricalImports } from "./services/historical-imports.js";
import { AutomaticConnection } from "./services/automatic-connection.js";
import { MediaRetries } from "./services/media-retries.js";
import { WindowsStartup, canManageWindowsStartup, createStartupRegistry } from "./windows/windows-startup.js";
import { standalonePilotRoot } from "./standalone-pilot.js";
import { DiagnosticLog } from "./diagnostics/diagnostic-log.js";

const startupOptions = readStartupOptions();
const configuration = readConfiguration({
  demo: startupOptions.demo,
  dataRoot: startupOptions.standalonePilot ? standalonePilotRoot() : startupOptions.dataRoot,
  standalonePilot: startupOptions.standalonePilot,
});
const launcherPath = path.join(projectFolder, configuration.standalonePilot ? "StandaloneLauncher.exe" : "InboxLauncher.exe");
const windowsStartup = new WindowsStartup({ launcherPath, stateFolder: configuration.stateFolder,
  available: configuration.standalonePilot ? fs.existsSync(launcherPath) : canManageWindowsStartup({ configuration, launcherPath }),
  registry: createStartupRegistry({ desktopPilot: Boolean(configuration.standalonePilot), fixtureKey: startupOptions.startupFixtureKey }),
});
if (startupOptions.configureStartup) {
  if (!windowsStartup.available) throw new Error("Startup setup is available only in the installed normal app.");
  await windowsStartup.initialize();
  if (windowsStartup.status.error || windowsStartup.status.enabled !== windowsStartup.status.registered) process.exit(1);
  process.exit(0);
}
const lockPath = path.join(configuration.stateFolder, "instance.lock");
try {
  const oldProcessId = Number(fs.readFileSync(lockPath, "utf8"));
  if (Number.isInteger(oldProcessId) && oldProcessId > 0) {
    try {
      process.kill(oldProcessId, 0);
      throw new Error(
        "The inbox is already running. Open its existing control panel.",
      );
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
  fs.unlinkSync(lockPath);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
fs.writeFileSync(lockPath, String(process.pid), { flag: "wx" });
process.on("exit", () => {
  try {
    fs.unlinkSync(lockPath);
  } catch {}
});
await windowsStartup.initialize();
if (startupOptions.background && windowsStartup.available && !windowsStartup.status.enabled) process.exit(0);

if (process.platform === "win32") void prepareFolderPicker(configuration).catch(() => {
  console.error("Folder picker preparation failed. Typed folder paths remain available.");
});

const applicationVersion = JSON.parse(fs.readFileSync(path.join(projectFolder, "package.json"), "utf8")).version;
const diagnostics = new DiagnosticLog({ stateFolder: configuration.stateFolder,
  sharedFolder: configuration.demo || startupOptions.startupFixtureKey || process.env.INBOX_DESKTOP_VERIFY === "1"
    ? "" : configuration.diagnosticsSharedFolder, version: applicationVersion });
configuration.diagnostics = diagnostics;
const diagnosticError = phase => error => diagnostics.record("app_fault", {
  phase, code: error?.code || "unknown", errorType: error?.name,
});
process.on("uncaughtExceptionMonitor", diagnosticError("process"));
const store = new DownloadStore(
  path.join(configuration.stateFolder, "inbox.sqlite"),
);
store.diagnostics = diagnostics;
async function createSource() {
  if (configuration.demo) return new DemoConnection();
  if (configuration.standalonePilot) {
    const { BaileysConnection } = await import("../pilot/baileys-connection.js");
    return new BaileysConnection(configuration, { isSelectedGroup: groupId => Boolean(store.getGroup(groupId)?.linked) });
  }
  const { WhatsAppConnection } = await import("./whatsapp/whatsapp-connection.js");
  return new WhatsAppConnection(configuration);
}
const source = await createSource();
diagnostics.record("app_started", { groups: store.listGroups().length });
diagnostics.start();
const downloader = new AttachmentDownloader({ store, source, configuration, onError: diagnosticError("worker") });
const recovery = new HistoryRecovery({
  store,
  source,
  downloader,
  configuration,
  onError: diagnosticError("recovery"),
});
const historyImports = new HistoricalImports({ store, source, downloader, configuration });
const automaticConnection = new AutomaticConnection({ source });
const mediaRetries = new MediaRetries({ store, source, downloader, configuration });
source.on("message", (message) => {
  try {
    downloader.receive(message);
  } catch (error) {
    diagnosticError("worker")(error);
  }
});
source.on("ready", () => {
  void downloader.kick();
  void recovery.run();
  void historyImports.run();
  mediaRetries.check();
});
source.on("status", (status) => console.log(`[WhatsApp] ${status.detail}`));
const server = createControlServer({
  store,
  source,
  downloader,
  recovery,
  historyImports,
  configuration,
  publicFolder: path.join(projectFolder, "public"),
  shutdown,
  automaticConnection,
  windowsStartup,
  diagnostics,
});
source.on("status", status => diagnostics.record("connection_state", { state: status.state }));
const diagnosticHeartbeat = setInterval(() => {
  const counts = store.summary();
  diagnostics.record("heartbeat", { state: source.status.state, saved: counts.saved, failed: counts.failed,
    pending: counts.pending, duplicates: counts.duplicate, uptimeSeconds: Math.floor(process.uptime()),
    groups: store.listGroups().length });
}, 60000);
diagnosticHeartbeat.unref();
const dashboardUrl = `http://127.0.0.1:${configuration.port}`;
server.listen(configuration.port, "127.0.0.1", () => {
  recovery.start();
  historyImports.start();
  mediaRetries.start();
  console.log(
    `\nWhatsapp downloader${configuration.demo ? " — DEMO (no real WhatsApp QR)" : ""}\nControl panel: ${dashboardUrl}\nClient destinations are shown in the control panel.\nLeave the collector running for automatic downloads. Stop it from the control panel or press Ctrl+C here.\n`,
  );
  if (startupOptions.openBrowser && process.platform === "win32") {
    execFile("explorer.exe", [dashboardUrl], () => {});
  }
  const savedSession = configuration.standalonePilot ? source.hasSavedSession() :
    !configuration.demo && fs.existsSync(path.join(configuration.stateFolder, "session", "session"));
  void automaticConnection.start(savedSession);
});
server.on("error", async (error) => {
  console.error(`Cannot open the control panel: ${error.message}`);
  await shutdown(1);
});

let stopping = false;
async function shutdown(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  diagnostics.record("app_stopping", { trigger: "shutdown" });
  diagnostics.stop();
  clearInterval(diagnosticHeartbeat);
  automaticConnection.suspend();
  mediaRetries.stop();
  console.log("Stopping the inbox…");
  server.close();
  server.closeIdleConnections();
  // Closing WhatsApp also interrupts a download that is waiting on the network.
  const downloadShutdown = downloader.stop();
  const recoveryShutdown = recovery.stop();
  const importShutdown = historyImports.stop();
  await source.stop();
  await automaticConnection.stop();
  await recoveryShutdown;
  await importShutdown;
  await downloadShutdown;
  store.close();
  server.closeAllConnections();
  // All accepted work is durable and workers are stopped. Do not let library
  // timers or an inherited console input handle keep the installed collector alive.
  process.exit(exitCode);
}
process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
