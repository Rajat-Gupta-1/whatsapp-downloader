import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { HistoricalImports } from "../src/services/historical-imports.js";

function fixture(context, response = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-history-import-"));
  const store = new DownloadStore(path.join(root, "test.sqlite"));
  const folder = path.join(root, "client"); fs.mkdirSync(folder);
  store.saveGroup({ groupId: "111@g.us", groupName: "First", clientName: "First",
    folderName: "First__111", destinationPath: folder }, Date.parse("2026-10-01T00:00:00Z"));
  const messages = new Map();
  let boundaryReached = response.boundaryReached ?? true;
  const source = { ready: true, isReady() { return this.ready; }, getMessage: async id => messages.get(id),
    fetchHistory: async (groupId, options) => {
      assert.equal(groupId, "111@g.us"); assert.equal(options.limit, 100);
      return { messages: [...messages.values()], boundaryReached, detail: "Limited fixture history" };
    } };
  const configuration = { downloadFolder: path.join(root, "default"), timeZone: "UTC",
    maximumDownloadAttempts: 1, maximumFileSizeMegabytes: 1, retryDelaySeconds: 1,
    maximumHistoryImportMessages: 100, recoveryIntervalSeconds: 300 };
  const downloader = new AttachmentDownloader({ store, source, configuration });
  const imports = new HistoricalImports({ store, source, downloader, configuration });
  const message = (id, date, groupId = "111@g.us", content = id) => {
    const entry = { id: { _serialized: id }, from: groupId, fromMe: false, type: "document", hasMedia: true,
      timestamp: Date.parse(date) / 1000,
      downloadMedia: async () => ({ filename: "same.pdf", mimetype: "application/pdf", data: Buffer.from(content).toString("base64") }) };
    messages.set(id, entry); return entry;
  };
  async function settle() { await imports.running; while (downloader.running) await downloader.running; }
  context.after(async () => { await imports.stop(); await downloader.stop(); store.close(); fs.rmSync(root, { recursive: true, force: true }); });
  return { root, store, source, downloader, imports, message, settle, folder,
    setBoundary(value) { boundaryReached = value; } };
}

test("only an explicit range accepts legacy files; imports preserve periods/checkpoints and remain idempotent", async context => {
  const f = fixture(context);
  const inside = f.message("inside", "2026-01-02T23:59:59Z");
  f.message("outside", "2026-01-03T00:00:00Z");
  f.message("before", "2026-01-01T23:59:59Z");
  f.downloader.receive(inside);
  assert.equal(f.store.summary().saved, 0);
  f.store.recordRecovery("111@g.us", { status: "checked", checkedThrough: 123 });
  const job = f.imports.request("111@g.us", "2026-01-02", "2026-01-02");
  await f.settle();
  assert.equal(f.store.getHistoryImport(job.importId).status, "checked");
  assert.equal(f.store.getDownload("inside").status, "saved");
  assert.equal(f.store.getDownload("outside"), undefined);
  assert.equal(f.store.getDownload("before"), undefined);
  assert.equal(f.store.getRecoveryState("111@g.us").checkedThrough, 123);
  assert.equal(f.store.isEligible("111@g.us", inside.timestamp), false);
  const repeated = f.imports.request("111@g.us", "2026-01-02", "2026-01-02"); await f.settle();
  assert.equal(f.store.summary().saved, 1);
  assert.equal(f.store.historyImports().find(item => item.importId === repeated.importId).matched, 1);
});

test("incomplete range scans retain exposed files and truthful outcomes; retry and cancellation persist", async context => {
  const f = fixture(context, { boundaryReached: false });
  f.message("available", "2026-01-02T10:00:00Z");
  const job = f.imports.request("111@g.us", "2026-01-02", "2026-01-02"); await f.settle();
  assert.equal(f.store.getHistoryImport(job.importId).status, "incomplete");
  assert.equal(f.store.summary().saved, 1);
  f.setBoundary(true); f.imports.retry(job.importId); await f.settle();
  assert.equal(f.store.getHistoryImport(job.importId).status, "checked");
  f.source.ready = false;
  const queued = f.store.createHistoryImport({ ...job, since: job.since - 100, before: job.before - 100 });
  f.imports.cancel(queued.importId);
  assert.equal(f.store.getHistoryImport(queued.importId).status, "cancelled");
});

test("foreign identities and unapproved imports cannot bypass historical eligibility", async context => {
  const f = fixture(context);
  f.message("foreign", "2026-01-02T10:00:00Z", "222@g.us");
  const job = f.imports.request("111@g.us", "2026-01-02", "2026-01-02"); await f.settle();
  assert.equal(f.store.getHistoryImport(job.importId).status, "failed");
  assert.equal(f.store.getDownload("foreign"), undefined);
  const old = f.message("unapproved", "2026-01-02T10:00:00Z");
  assert.equal(f.downloader.receiveImported(old, "not-a-persisted-request"), undefined);
  assert.equal(f.store.getDownload("unapproved"), undefined);
});

test("interrupted explicit scans requeue after restart and retain their original destination", async context => {
  const f = fixture(context);
  const range = { groupId: "111@g.us", startDate: "2026-01-02", endDate: "2026-01-02", timeZone: "UTC",
    since: Date.parse("2026-01-02T00:00:00Z") / 1000, before: Date.parse("2026-01-03T00:00:00Z") / 1000,
    messageLimit: 100, destinationPath: f.folder };
  const job = f.store.createHistoryImport(range);
  f.store.updateHistoryImport(job.importId, "scanning", "Interrupted fixture");
  const replacement = path.join(f.root, "new-folder"); fs.mkdirSync(replacement);
  f.store.saveGroup({ ...f.store.getGroup("111@g.us"), destinationPath: replacement });
  f.store.resetInterruptedImports();
  f.message("old-approved", "2026-01-02T10:00:00Z");
  await f.imports.run(); await f.settle();
  assert.equal(f.store.getDownload("old-approved").destinationPath, f.folder);
  assert.equal(f.store.getHistoryImport(job.importId).status, "checked");
});

test("current pause retains the requested range and cancellation prevents acceptance after an in-flight scan", async context => {
  const f = fixture(context);
  f.message("paused-import", "2026-01-02T10:00:00Z");
  const original = f.source.fetchHistory;
  let release;
  let waiting = new Promise(resolve => { release = resolve; });
  f.source.fetchHistory = async (...args) => { await waiting; return original(...args); };
  const job = f.imports.request("111@g.us", "2026-01-02", "2026-01-02");
  f.store.saveGroup({ ...f.store.getGroup("111@g.us"), enabled: false }); release(); await f.settle();
  assert.equal(f.store.getHistoryImport(job.importId).status, "queued");
  assert.equal(f.store.getDownload("paused-import"), undefined);
  f.store.saveGroup({ ...f.store.getGroup("111@g.us"), enabled: true });
  await f.imports.run(); await f.settle();
  assert.equal(f.store.getDownload("paused-import").status, "saved");
  f.message("cancelled-file", "2026-01-03T10:00:00Z");
  waiting = new Promise(resolve => { release = resolve; });
  const cancelled = f.imports.request("111@g.us", "2026-01-03", "2026-01-03");
  f.imports.cancel(cancelled.importId); release(); await f.settle();
  assert.equal(f.store.getHistoryImport(cancelled.importId).status, "cancelled");
  assert.equal(f.store.getDownload("cancelled-file"), undefined);
});

test("historical service rejects oversized history windows before accepting messages", async context => {
  const f = fixture(context);
  const sample = f.message("over-limit", "2026-01-02T10:00:00Z");
  f.source.fetchHistory = async () => ({ messages: Array(101).fill(sample), boundaryReached: true });
  const job = f.imports.request("111@g.us", "2026-01-02", "2026-01-02"); await f.settle();
  assert.equal(f.store.getHistoryImport(job.importId).status, "failed");
  assert.equal(f.store.getDownload(sample.id._serialized), undefined);
});

test("new live files stay flat while requested date-range files use only the selected-range folder", async context => {
  const f = fixture(context);
  const live = f.message("live-flat", "2026-10-02T12:00:00Z");
  f.downloader.receive(live); await f.settle();
  const liveRow = f.store.getDownload("live-flat");
  assert.equal(liveRow.relativeFolder, ""); assert.equal(path.dirname(liveRow.filePath), ".");
  assert.deepEqual(fs.readdirSync(f.folder).filter(name => fs.statSync(path.join(f.folder, name)).isDirectory()), []);
  f.source.ready = false;
  f.message("range-file", "2026-01-02T12:00:00Z");
  f.source.ready = true;
  const job = f.imports.request("111@g.us", "2026-01-01", "2026-01-03"); await f.settle();
  const ranged = f.store.getDownload("range-file");
  assert.equal(job.relativeFolder, "2026-01-01 to 2026-01-03");
  assert.equal(path.dirname(ranged.filePath), job.relativeFolder);
  assert.ok(fs.existsSync(path.join(f.folder, ranged.filePath)));
  const duplicate = f.message("same-again", "2026-10-03T12:00:00Z", "111@g.us", "range-file");
  f.downloader.receive(duplicate); await f.settle();
  assert.equal(f.store.getDownload("same-again").status, "duplicate");
  assert.equal(f.store.getDownload("same-again").filePath, ranged.filePath);
});

test("accepted legacy rows keep their monthly publication path after the layout change", async context => {
  const f = fixture(context);
  const old = f.message("old-accepted", "2026-10-03T12:00:00Z");
  f.store.addMessage({ messageId: "old-accepted", groupId: "111@g.us", sentAt: old.timestamp, destinationPath: f.folder });
  await f.downloader.kick(); await f.settle();
  assert.equal(path.dirname(f.store.getDownload("old-accepted").filePath), "2026-10");
});

test("oversized new and retained legacy ranges cannot start scans or retry; accepted records stay retained", async context => {
  const f = fixture(context);
  assert.throws(() => f.imports.request("111@g.us", "2026-01-01", "2026-04-02"), /91 (?:inclusive )?days/);
  assert.equal(f.store.historyImports().length, 0);
  let scans = 0; f.source.fetchHistory = async () => { scans++; throw new Error("Unexpected scan"); };
  const old = f.store.createHistoryImport({ groupId: "111@g.us", startDate: "2026-01-01", endDate: "2026-06-01", timeZone: "UTC", since: 1767225600, before: 1780358400, messageLimit: 100, destinationPath: f.folder, relativeFolder: "old range" });
  f.store.updateHistoryImport(old.importId, "scanning", "Pre-cap accepted fixture");
  const accepted = f.message("accepted-before-cap", "2026-02-01T12:00:00Z");
  assert.ok(f.downloader.receiveImported(accepted, old.importId));
  await f.settle();
  const original = f.store.getDownload("accepted-before-cap");
  assert.equal(original.status, "saved");
  f.store.updateHistoryImport(old.importId, "queued", "Interrupted old scan");
  await f.imports.run();
  assert.equal(scans, 0);
  assert.equal(f.store.getHistoryImport(old.importId).status, "failed");
  assert.throws(() => f.imports.retry(old.importId), /91 (?:inclusive )?days/);
  assert.ok(f.store.getHistoryImport(old.importId));
  assert.deepEqual(f.store.getDownload("accepted-before-cap"), original);
  assert.ok(fs.existsSync(path.join(original.destinationPath, original.filePath)));
});
