import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { safeFileName, containedPath } from "../src/storage/safe-paths.js";
import { WhatsAppConnection } from "../src/whatsapp/whatsapp-connection.js";
import { createHash } from "node:crypto";

function fixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-security-download-"));
  const folder = path.join(root, "client"); fs.mkdirSync(folder);
  const store = new DownloadStore(path.join(root, "fixture.sqlite"));
  store.saveGroup({ groupId: "111@g.us", groupName: "Fixture", clientName: "Client", folderName: "client", destinationPath: folder }, 1000);
  const source = { ready: true, isReady() { return this.ready; }, getMessage: async id => messages.get(id) };
  const messages = new Map();
  const configuration = { downloadFolder: path.join(root, "default"), timeZone: "UTC", maximumDownloadAttempts: 1, maximumFileSizeMegabytes: 1, retryDelaySeconds: 1 };
  const downloader = new AttachmentDownloader({ store, source, configuration });
  const message = (id, data = "fixture bytes", filename = "invoice.pdf") => {
    const item = { id: { _serialized: id }, from: "111@g.us", fromMe: false, timestamp: 100,
      type: "document", hasMedia: true,
      downloadMedia: async () => ({ filename, mimetype: "application/octet-stream", data: Buffer.from(data).toString("base64") }) };
    messages.set(id, item); return item;
  };
  const settle = async () => { while (downloader.running) await downloader.running; };
  context.after(async () => { await downloader.stop(); store.close(); fs.rmSync(root, { recursive: true, force: true }); });
  return { root, folder, store, source, downloader, message, settle };
}

test("SEC-DL-001 connection loss during media download retains pending work without publishing", async context => {
  const f = fixture(context); const item = f.message("disconnect");
  item.downloadMedia = async () => { f.source.ready = false; return { filename: "a.pdf", data: "Zml4dHVyZQ==" }; };
  f.downloader.receive(item); await f.settle();
  assert.equal(f.store.getDownload("disconnect").status, "pending");
  assert.equal(f.store.getDownload("disconnect").attempts, 0);
  assert.deepEqual(fs.readdirSync(f.folder), []);
});

test("SEC-DL-002 shutdown during media download cannot publish after stop was requested", async context => {
  const f = fixture(context); const item = f.message("shutdown");
  item.downloadMedia = async () => { f.downloader.stopping = true; return { filename: "a.pdf", data: "Zml4dHVyZQ==" }; };
  f.downloader.receive(item); await f.settle();
  assert.equal(f.store.getDownload("shutdown").status, "pending");
  assert.deepEqual(fs.readdirSync(f.folder), []);
});

test("SEC-DL-005 replacing a ready session blocks stale media and retains work for a fresh retry", async context => {
  const f = fixture(context); f.source.sessionVersion = 1;
  const item = f.message("session-switch");
  const normalDownload = item.downloadMedia;
  item.downloadMedia = async () => { f.source.sessionVersion = 2; return normalDownload(); };
  let releaseFresh;
  const freshLookup = new Promise(resolve => { releaseFresh = resolve; });
  let freshReadStarted;
  const freshRead = new Promise(resolve => { freshReadStarted = resolve; });
  f.source.getMessage = () => { freshReadStarted(); return freshLookup; };
  f.downloader.receive(item);
  let timeout;
  try {
    await Promise.race([freshRead, new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error("Fresh-session lookup did not start")), 3000);
    })]);
    assert.equal(f.store.getDownload("session-switch").status, "pending");
    assert.deepEqual(fs.readdirSync(f.folder), []);
  } finally { clearTimeout(timeout); releaseFresh({ ...item, downloadMedia: normalDownload }); }
  await f.settle();
  assert.equal(f.store.getDownload("session-switch").status, "saved");
  assert.equal(fs.readdirSync(f.folder).length, 1);
});

test("SEC-DL-006 disconnect exceptions do not consume the last retry or discard accepted work", async context => {
  const f = fixture(context); const item = f.message("network-error"); const normal = item.downloadMedia;
  item.downloadMedia = async () => { f.source.ready = false; throw Error("fixture disconnection"); };
  f.downloader.receive(item); await f.settle();
  assert.equal(f.store.getDownload("network-error").attempts, 0);
  f.source.ready = true; item.downloadMedia = normal;
  await f.downloader.kick(); await f.settle();
  assert.equal(f.store.getDownload("network-error").status, "saved");
});

test("SEC-STATE-001 connection epochs change at ready boundaries but not harmless detail updates", () => {
  const source = new WhatsAppConnection({});
  source.setStatus("ready", "fixture"); const first = source.sessionVersion;
  source.setStatus("ready", "updated text"); assert.equal(source.sessionVersion, first);
  source.setStatus("disconnected", "fixture"); assert.ok(source.sessionVersion > first);
  const disconnected = source.sessionVersion;
  source.setStatus("ready", "replaced session"); assert.ok(source.sessionVersion > disconnected);
});

test("SEC-STATE-002 history descriptor from a replaced session cannot be scanned", async () => {
  const source = new WhatsAppConnection({}); source.setStatus("ready", "fixture");
  source.client = { pupPage: { evaluate: async () => {
    source.setStatus("disconnected", "fixture"); source.setStatus("ready", "new session");
    return [{ groupId: "111@g.us", groupName: "Fixture" }];
  } } };
  await assert.rejects(source.readHistory("111@g.us", { since: 0, through: 100, limit: 100 }), /session changed/);
});

test("SEC-DL-003 checking a missing duplicate original never recreates its old directory", async context => {
  const f = fixture(context); const old = f.message("old");
  f.store.addMessage({ messageId: "old", groupId: "111@g.us", sentAt: 100, destinationPath: f.folder });
  await f.downloader.kick(); await f.settle();
  const oldParent = path.dirname(path.join(f.folder, f.store.getDownload("old").filePath));
  assert.ok(oldParent.startsWith(f.folder + path.sep));
  fs.rmSync(oldParent, { recursive: true });
  f.downloader.receive(f.message("new")); await f.settle();
  assert.equal(f.store.getDownload("new").status, "saved");
  assert.equal(fs.existsSync(oldParent), false);
});

for (const [index, media] of [
  { filename: "bad.pdf", data: "Zml4dHVyZQ==$" },
  { filename: "bad.pdf", data: "a" },
  { filename: "bad.pdf", data: "abcd=abc" },
  { filename: "bad.pdf", data: Buffer.from("raw bytes") },
  { filename: { unexpected: true }, data: "Zml4dHVyZQ==" },
].entries()) test(`SEC-DL-10${index} invalid media encoding or filename cannot publish a file`, async context => {
  const f = fixture(context); const item = f.message("invalid"); item.downloadMedia = async () => media;
  f.downloader.receive(item); await f.settle();
  assert.equal(f.store.getDownload("invalid").status, "failed");
  assert.deepEqual(fs.readdirSync(f.folder), []);
});

test("SEC-DL-004 executable-looking attachments are saved as data and never executed", async context => {
  const f = fixture(context); const marker = path.join(f.root, "unexpected-execution.txt");
  const bytes = '@echo off\r\necho unexpected > "' + marker + '"\r\n';
  f.downloader.receive(f.message("passive-command", bytes, "passive-test.cmd")); await f.settle();
  const row = f.store.getDownload("passive-command");
  assert.equal(row.status, "saved"); assert.equal(fs.existsSync(marker), false);
  assert.equal(fs.readFileSync(path.join(f.folder, row.filePath), "utf8"), bytes);
});

test("SEC-FS-001 disk-full write failure removes temporary output and records failure", async context => {
  const f = fixture(context); const originalWrite = fs.writeFileSync;
  try {
    fs.writeFileSync = (target, ...args) => {
      if (typeof target === "number") throw Object.assign(new Error("fixture disk full"), { code: "ENOSPC" });
      return originalWrite(target, ...args);
    };
    f.downloader.receive(f.message("disk-full")); await f.settle();
  } finally { fs.writeFileSync = originalWrite; }
  assert.equal(f.store.getDownload("disk-full").status, "failed");
  assert.deepEqual(fs.readdirSync(f.folder), []);
});

test("SEC-FS-002 publication permission failure removes staging and never claims success", async context => {
  const f = fixture(context); const originalLink = fs.linkSync;
  try {
    fs.linkSync = () => { throw Object.assign(new Error("fixture denied"), { code: "EACCES" }); };
    f.downloader.receive(f.message("denied")); await f.settle();
  } finally { fs.linkSync = originalLink; }
  assert.equal(f.store.getDownload("denied").status, "failed");
  assert.deepEqual(fs.readdirSync(f.folder), []);
});

test("SEC-FS-003 conflicting content at the deterministic target is never overwritten", async context => {
  const f = fixture(context); const id = "collision";
  const hash = createHash("sha256").update(id).digest("hex");
  const target = path.join(f.folder, `100_${hash}_invoice.pdf`);
  fs.writeFileSync(target, "existing different content");
  f.downloader.receive(f.message(id)); await f.settle();
  assert.equal(f.store.getDownload(id).status, "failed");
  assert.equal(fs.readFileSync(target, "utf8"), "existing different content");
  assert.equal(fs.readdirSync(f.folder).length, 1);
});

test("SEC-FS-004 modified duplicate originals are not trusted and are never overwritten", async context => {
  const f = fixture(context);
  f.downloader.receive(f.message("first")); await f.settle();
  const first = path.join(f.folder, f.store.getDownload("first").filePath);
  fs.writeFileSync(first, "changed outside the application");
  f.downloader.receive(f.message("second")); await f.settle();
  assert.equal(f.store.getDownload("second").status, "saved");
  assert.equal(fs.readFileSync(first, "utf8"), "changed outside the application");
  assert.equal(fs.readdirSync(f.folder).length, 2);
});

test("SEC-DL-007 hostile message metadata cannot create queued files", async context => {
  const f = fixture(context);
  for (const patch of [{ isStatus: true }, { timestamp: NaN }, { timestamp: Infinity }, { id: {} }, { from: "someone@c.us" }, { from: "999@g.us" }]) {
    f.downloader.receive({ ...f.message("ignored"), ...patch });
  }
  await f.settle();
  assert.equal(f.store.recentDownloads().length, 0);
  assert.deepEqual(fs.readdirSync(f.folder), []);
});

test("SEC-DL-008 advertised oversize attachments are rejected before downloading media", async context => {
  const f = fixture(context); const item = f.message("known-large");
  let called = false;
  item.rawData = { size: 2 * 1024 * 1024 };
  item.downloadMedia = async () => { called = true; throw Error("Must not run"); };
  f.downloader.receive(item); await f.settle();
  assert.equal(called, false);
  assert.equal(f.store.getDownload("known-large").status, "failed");
  assert.deepEqual(fs.readdirSync(f.folder), []);
});

test("SEC-PATH-001 hostile filename corpus stays in one safe Windows leaf", () => {
  for (const value of ["../escape.pdf", "..\\escape.cmd", "C:\\Windows\\a.dll", "x:secret", "CON", "AUX.txt", "NUL ", "COM¹.pdf", "LPT9.zip", "a\u0000b", "a\r\nb", "<img src=x onerror=alert(1)>.html", "...", "a".repeat(2000)]) {
    const leaf = safeFileName(value);
    assert.ok(leaf.length > 0 && leaf.length <= 100);
    assert.doesNotMatch(leaf, /[\\/:<>"|?*\u0000-\u001f]/);
    assert.doesNotMatch(leaf, /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i);
    const root = path.resolve(os.tmpdir(), "fixture-only");
    assert.equal(path.dirname(containedPath(root, leaf)), root);
  }
});
