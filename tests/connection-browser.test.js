import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { installedBrowsers, findBrowser } from "../src/whatsapp/browser-discovery.js";
import { ConnectionBrowser } from "../src/server/connection-browser.js";
import { WhatsAppConnection } from "../src/whatsapp/whatsapp-connection.js";

const environment = { PROGRAMFILES: path.resolve("fixture-programs"), "PROGRAMFILES(X86)": path.resolve("fixture-programs-x86"), LOCALAPPDATA: path.resolve("fixture-local") };
const chrome = path.join(environment.PROGRAMFILES, "Google/Chrome/Application/chrome.exe");
const edge = path.join(environment["PROGRAMFILES(X86)"], "Microsoft/Edge/Application/msedge.exe");

test("automatic browser discovery prefers Chrome on fresh staff machines and retains Edge-only support", () => {
  const options = { environment, exists: file => [chrome, edge].includes(file) };
  assert.equal(findBrowser("", options), chrome);
  assert.deepEqual(installedBrowsers(options).map(browser => browser.id), ["chrome", "edge"]);
  assert.equal(findBrowser("", { environment, exists: file => file === edge }), edge);
  assert.throws(() => findBrowser("", { environment, exists: () => false }), /Install one/);
});

test("explicit browser configuration and valid environment overrides remain authoritative", () => {
  const options = { environment: { ...environment, WHATSAPP_BROWSER_PATH: edge }, exists: file => [chrome, edge].includes(file) };
  assert.equal(findBrowser(chrome, options), chrome);
  assert.equal(findBrowser(edge, options), edge);
  assert.equal(findBrowser("", options), edge);
  assert.throws(() => findBrowser("missing-configured.exe", options), /configured browser/);
  assert.equal(findBrowser("", { ...options, environment: { ...environment, WHATSAPP_BROWSER_PATH: "missing.exe" } }), chrome);
});

function fixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-browser-choice-"));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, "config.json");
  const settings = { port: 3210, downloadFolder: "unchanged-folder", browserExecutable: "", unknownOption: "preserved" };
  fs.writeFileSync(file, JSON.stringify(settings));
  const configuration = { ...settings, dataRoot: root, demo: false };
  const source = { status: { state: "error" }, closed: false, unlinking: false, connectionTask: null };
  const discover = () => [{ id: "chrome", label: "Google Chrome", executablePath: chrome }, { id: "edge", label: "Microsoft Edge", executablePath: edge }];
  return { root, file, settings, configuration, source, choice: new ConnectionBrowser({ configuration, source, discover }) };
}

test("browser choice persists across restart without changing client settings or creating session data", context => {
  const f = fixture(context);
  f.choice.select("chrome");
  assert.deepEqual(JSON.parse(fs.readFileSync(f.file)), { ...f.settings, browserExecutable: chrome });
  assert.equal(f.configuration.browserExecutable, chrome);
  const reopened = new ConnectionBrowser({ configuration: { ...JSON.parse(fs.readFileSync(f.file)), dataRoot: f.root }, source: f.source, discover: f.choice.discover });
  assert.equal(reopened.state().selected, "chrome");
  f.choice.select("edge"); assert.equal(f.configuration.browserExecutable, edge);
  f.choice.select("auto"); assert.equal(f.configuration.browserExecutable, "");
  assert.deepEqual(fs.readdirSync(f.root), ["config.json"]);
});

test("browser selection rejects arbitrary paths, unavailable browsers, live connections and unsafe settings files", context => {
  const f = fixture(context);
  for (const id of [undefined, null, "custom", "C:/unknown.exe", {}, true]) assert.throws(() => f.choice.select(id), /Choose Automatic/);
  for (const state of ["ready", "connecting", "syncing", "qr", "unlinking"]) {
    f.source.status.state = state; assert.throws(() => f.choice.select("chrome"), /only when/);
  }
  f.source.status.state = "error"; f.source.connectionTask = Promise.resolve();
  assert.throws(() => f.choice.select("chrome"), /only when/); f.source.connectionTask = null;
  f.choice.discover = () => [];
  assert.throws(() => f.choice.select("chrome"), /not installed/);
  assert.deepEqual(JSON.parse(fs.readFileSync(f.file)), f.settings);
  const linkedFolder = path.join(f.root, "settings-target"); fs.mkdirSync(linkedFolder);
  const original = path.join(linkedFolder, "original.json"); fs.renameSync(f.file, original);
  fs.symlinkSync(linkedFolder, f.file, process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => f.choice.select("auto"), /could not be verified/);
  assert.deepEqual(JSON.parse(fs.readFileSync(original)), f.settings);
});

test("browser error messages identify zero-exit launch and Windows security block without suggesting a bypass", () => {
  const source = new WhatsAppConnection({});
  assert.match(source.describeFailure(new Error("Failed to launch the browser process: Code: 0 stderr:")), /Choose Google Chrome/);
  assert.match(source.describeFailure(new Error("Failed to launch the browser process: Code: 1260")), /administrator/);
  assert.doesNotMatch(source.describeFailure(new Error("Failed to launch the browser process: Code: 1260")), /Start Inbox.cmd/);
});
