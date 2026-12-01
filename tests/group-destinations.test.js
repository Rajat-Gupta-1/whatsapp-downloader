import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { validateGroupDestination } from "../src/storage/group-folders.js";

function fixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-destinations-"));
  const databasePath = path.join(root, "test.sqlite");
  const store = new DownloadStore(databasePath);
  const configuration = { downloadFolder: path.join(root, "default"), stateFolder: path.join(root, ".local"),
    timeZone: "UTC", maximumDownloadAttempts: 1, maximumFileSizeMegabytes: 1, retryDelaySeconds: 1 };
  const messages = new Map();
  const source = { isReady: () => true, getMessage: async id => messages.get(id) };
  const downloader = new AttachmentDownloader({ store, source, configuration });
  const makeFolder = name => { const folder = path.join(root, name); fs.mkdirSync(folder, { recursive: true }); return fs.realpathSync.native(folder); };
  const first = makeFolder("client-one");
  const second = makeFolder("new-client-one");
  const group = { groupId: "111@g.us", groupName: "First", clientName: "First", folderName: "First__111", destinationPath: first };
  store.saveGroup(group, 100000);
  function message(id, content, download) {
    const value = { id: { _serialized: id }, from: group.groupId, fromMe: false, hasMedia: true,
      type: "document", timestamp: 110, downloadMedia: download || (async () => ({
        filename: "same.pdf", mimetype: "application/pdf", data: Buffer.from(content).toString("base64"),
      })) };
    messages.set(id, value); return value;
  }
  async function drain() { while (downloader.running) await downloader.running; }
  context.after(async () => { await downloader.stop(); store.close(); fs.rmSync(root, { recursive: true, force: true }); });
  return { root, databasePath, store, configuration, downloader, first, second, group, makeFolder, message, drain };
}

test("destination changes pin accepted work, retain old files and deduplicate across own previous destinations", async context => {
  const f = fixture(context);
  f.downloader.receive(f.message("first", "original")); await f.drain();
  const original = f.store.getDownload("first");
  let release;
  const waiting = new Promise(resolve => { release = resolve; });
  f.downloader.receive(f.message("queued", "queued", async () => { await waiting; return {
    filename: "same.pdf", mimetype: "application/pdf", data: Buffer.from("queued").toString("base64"),
  }; }));
  f.store.saveGroup({ ...f.group, destinationPath: f.second }, 120000);
  release(); await f.drain();
  f.downloader.receive(f.message("new", "different")); await f.drain();
  f.downloader.receive(f.message("repeat", "original")); await f.drain();
  assert.equal(f.store.getDownload("queued").destinationPath, f.first);
  assert.equal(f.store.getDownload("new").destinationPath, f.second);
  assert.equal(f.store.getDownload("repeat").status, "duplicate");
  assert.equal(f.store.getDownload("repeat").destinationPath, f.first);
  assert.equal(fs.readFileSync(path.join(f.first, original.filePath), "utf8"), "original");
  assert.equal(f.store.folderAssignments().length, 2);
  const reopened = new DownloadStore(f.databasePath);
  try { assert.equal(reopened.getDownload("queued").destinationPath, f.first); }
  finally { reopened.close(); }
});

test("current, historical, nested, linked and protected destinations cannot be shared", context => {
  const f = fixture(context);
  f.store.saveGroup({ ...f.group, destinationPath: f.second }, 120000);
  const publicFolder = path.resolve("public");
  for (const folder of [f.first, f.second, f.makeFolder("client-one/child")])
    assert.throws(() => validateGroupDestination(folder, "222@g.us", f.store, f.configuration, publicFolder), /another group/);
  const link = path.join(f.root, "alias");
  fs.symlinkSync(f.first, link, "junction");
  assert.throws(() => validateGroupDestination(link, "222@g.us", f.store, f.configuration, publicFolder), /links/);
  const privateFolder = f.makeFolder(".local");
  assert.throws(() => validateGroupDestination(privateFolder, f.group.groupId, f.store, f.configuration, publicFolder), /outside/);
  assert.throws(() => validateGroupDestination(path.join(f.root, "missing"), f.group.groupId, f.store, f.configuration, publicFolder), /existing/);
});

test("Windows Start Menu and Startup folders cannot receive group attachments", context => {
  const f = fixture(context);
  const original = { APPDATA: process.env.APPDATA, ProgramData: process.env.ProgramData };
  context.after(() => { for (const [name, value] of Object.entries(original))
    if (value === undefined) delete process.env[name]; else process.env[name] = value; });
  // Disposable stand-ins only; never the operator's real Startup folders.
  process.env.APPDATA = f.makeFolder("roaming");
  process.env.ProgramData = f.makeFolder("program-data");
  const publicFolder = path.resolve("public");
  for (const root of [process.env.APPDATA, process.env.ProgramData]) {
    const startup = f.makeFolder(path.relative(f.root, path.join(root, "Microsoft", "Windows", "Start Menu", "Programs", "Startup")));
    for (const folder of [startup, path.dirname(startup), path.join(root, "Microsoft")])
      assert.throws(() => validateGroupDestination(folder, "222@g.us", f.store, f.configuration, publicFolder), /outside/);
  }
  const ordinary = f.makeFolder("roaming/ordinary-client");
  assert.equal(validateGroupDestination(ordinary, "222@g.us", f.store, f.configuration, publicFolder), ordinary);
});

test("desktop groups can use an external folder while protecting app data and historical ownership", context => {
  const f = fixture(context);
  const dataRoot = f.makeFolder("app-data/WhatsappDownloaderPilot");
  const configuration = { ...f.configuration, standalonePilot: true,
    stateFolder: path.join(dataRoot, ".local"), downloadFolder: path.join(dataRoot, "downloads") };
  const legacy = f.makeFolder("app-data/WhatsappDownloaderPilot/downloads/Legacy Client");
  f.store.saveGroup({ ...f.group, destinationPath: legacy }, 120000);
  f.store.saveGroup({ ...f.group, destinationPath: f.second }, 130000);
  const publicFolder = path.resolve("public");
  assert.equal(validateGroupDestination(f.second, f.group.groupId, f.store, configuration, publicFolder), f.second);
  assert.equal(validateGroupDestination(legacy, f.group.groupId, f.store, configuration, publicFolder), legacy);
  assert.throws(() => validateGroupDestination(legacy, "222@g.us", f.store, configuration, publicFolder), /another group/);
  for (const name of ["app-data/WhatsappDownloaderPilot/.local", "app-data/WhatsappDownloaderPilot/dashboard",
    "app-data/ClientInvoiceInbox/.local"]) {
    assert.throws(() => validateGroupDestination(f.makeFolder(name), f.group.groupId, f.store, configuration, publicFolder), /outside/);
  }
});

test("remapping a legacy group materializes old record paths without moving files", context => {
  const f = fixture(context);
  const legacy = { groupId: "333@g.us", groupName: "Legacy", clientName: "Legacy", folderName: "Legacy__333" };
  f.store.saveGroup(legacy, 100000);
  f.store.addMessage({ messageId: "legacy-pending", groupId: legacy.groupId, sentAt: 101 });
  const oldFolder = f.makeFolder("default/Legacy__333");
  const chosen = f.makeFolder("legacy-selected");
  f.store.saveGroup({ ...legacy, destinationPath: chosen, legacyDestinationPath: oldFolder });
  assert.equal(f.store.getDownload("legacy-pending").destinationPath, oldFolder);
  assert.equal(f.store.getGroup(legacy.groupId).destinationPath, chosen);
  assert.equal(fs.existsSync(oldFolder), true);
});
