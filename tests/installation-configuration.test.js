import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readConfiguration, projectFolder } from "../src/configuration.js";
import { readStartupOptions } from "../src/startup-options.js";
import { officeLogFolder } from "../src/diagnostics/diagnostic-log.js";

test("installed first run creates private defaults and preserves edited settings across upgrades", (context) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-install-config-"));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const application = path.join(root, "program");
  const dataRoot = path.join(root, "operator data");
  fs.mkdirSync(path.join(application, "config"), { recursive: true });
  fs.copyFileSync(path.join(projectFolder, "config/default-settings.json"),
    path.join(application, "config/default-settings.json"));
  const userDownloads = path.join(root, "Fixture Downloads");
  const first = readConfiguration({ root: application, dataRoot, userDownloads });
  assert.equal(first.suggestedClientFolderRoot, userDownloads);
  assert.equal(fs.existsSync(userDownloads), false);
  assert.equal(first.stateFolder, path.join(dataRoot, ".local"));
  assert.equal(first.downloadFolder, path.join(dataRoot, "downloads"));
  assert.equal(fs.existsSync(path.join(application, ".local")), false);
  const configurationPath = path.join(dataRoot, "config.json");
  const settings = JSON.parse(fs.readFileSync(configurationPath, "utf8"));
  settings.maximumDownloadAttempts = 7;
  fs.writeFileSync(configurationPath, JSON.stringify(settings));
  const second = readConfiguration({ root: application, dataRoot, userDownloads });
  assert.equal(second.maximumDownloadAttempts, 7);
  const desktop = readConfiguration({ root: application, dataRoot, userDownloads, standalonePilot: true });
  assert.equal(desktop.suggestedClientFolderRoot, userDownloads);
  assert.equal(desktop.downloadFolder, first.downloadFolder);
  assert.equal(desktop.stateFolder, first.stateFolder);
  assert.equal(desktop.maximumDownloadAttempts, 7);
  assert.equal(desktop.diagnosticsSharedFolder, officeLogFolder);
  settings.diagnosticsSharedFolder = "";
  fs.writeFileSync(configurationPath, JSON.stringify(settings));
  assert.equal(readConfiguration({ root: application, dataRoot, userDownloads, standalonePilot: true }).diagnosticsSharedFolder, "");
  settings.diagnosticsSharedFolder = "relative/path";
  fs.writeFileSync(configurationPath, JSON.stringify(settings));
  assert.throws(() => readConfiguration({ root: application, dataRoot, userDownloads, standalonePilot: true }), /diagnosticsSharedFolder/);
  delete settings.diagnosticsSharedFolder;
  fs.writeFileSync(configurationPath, JSON.stringify(settings));
  assert.equal(fs.existsSync(userDownloads), false);
  const demo = readConfiguration({ root: application, dataRoot, demo: true });
  assert.equal(demo.stateFolder, path.join(dataRoot, ".demo"));
  assert.notEqual(demo.downloadFolder, first.downloadFolder);
});

test("startup options handle quoted data locations and reject invalid or unknown arguments", () => {
  const options = readStartupOptions(["--data-root", "C:/Operator Data/Inbox", "--demo", "--no-open"]);
  assert.equal(options.dataRoot, path.resolve("C:/Operator Data/Inbox"));
  assert.equal(options.demo, true);
  assert.equal(options.openBrowser, false);
  assert.equal(readStartupOptions([]).dataRoot, undefined);
  assert.throws(() => readStartupOptions(["--data-root", " "]), /must name/);
  assert.throws(() => readStartupOptions(["--unknown"]));
});
