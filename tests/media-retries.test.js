import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { MediaRetries } from "../src/services/media-retries.js";

function fixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-media-retries-"));
  const folder = path.join(root, "Client"); fs.mkdirSync(folder);
  const file = path.join(root, "test.sqlite");
  let store = new DownloadStore(file);
  store.saveGroup({ groupId: "111@g.us", groupName: "Fixture", clientName: "Client", folderName: "client", destinationPath: folder }, 1000);
  let now = 1000000;
  let available = false;
  let fetches = 0;
  const message = { id: { _serialized: "invoice" }, from: "111@g.us", timestamp: 100, hasMedia: true, type: "document",
    async downloadMedia() { fetches++; return available ? { filename: "invoice.pdf", data: Buffer.from("fixture PDF").toString("base64") } : undefined; } };
  const source = { ready: true, status: { state: "ready" }, isReady() { return this.ready; }, async getMessage() { return message; } };
  const configuration = { downloadFolder: root, timeZone: "UTC", maximumDownloadAttempts: 1, maximumFileSizeMegabytes: 1,
    retryDelaySeconds: 1, automaticRetryDelayMinutes: 5, maximumAutomaticRetryCycles: 2 };
  const workers = () => {
    const downloader = new AttachmentDownloader({ store, source, configuration, now: () => now });
    const retries = new MediaRetries({ store, source, downloader, configuration, now: () => now });
    return { downloader, retries };
  };
  let { downloader, retries } = workers();
  const settle = async () => { while (downloader.running) await downloader.running; };
  context.after(async () => {
    retries.stop(); await downloader.stop(); store.close();
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith("inbox-media-retries-"));
    fs.rmSync(root, { recursive: true, force: true });
  });
  return { root, folder, file, message, source, configuration, settle,
    get store() { return store; }, get downloader() { return downloader; }, get retries() { return retries; },
    now: () => now, setNow(value) { now = value; }, available(value) { available = value; }, fetches: () => fetches,
    async reopen() { retries.stop(); await downloader.stop(); store.close(); store = new DownloadStore(file); ({ downloader, retries } = workers()); },
  };
}

test("unavailable Wi-Fi media receives a durable delayed fresh lookup and saves after restart without duplicate publication", async context => {
  const f = fixture(context);
  f.downloader.receive(f.message); await f.settle();
  let row = f.store.recentDownloads()[0];
  assert.equal(row.status, "failed"); assert.equal(row.nextAutomaticRetryAt, f.now() + 300000);
  f.retries.check(); await f.settle(); assert.equal(f.fetches(), 1);
  await f.reopen();
  assert.equal(f.store.recentDownloads()[0].nextAutomaticRetryAt, row.nextAutomaticRetryAt);
  f.setNow(row.nextAutomaticRetryAt); f.source.ready = false;
  f.retries.check(); assert.equal(f.store.getDownload("invoice").status, "failed");
  const newDestination = path.join(f.root, "New client destination"); fs.mkdirSync(newDestination);
  f.store.saveGroup({...f.store.getGroup("111@g.us"), destinationPath: newDestination, legacyDestinationPath:f.folder});
  f.source.ready = true; f.available(true); f.retries.check(); await f.settle();
  row = f.store.recentDownloads()[0];
  assert.equal(row.status, "saved"); assert.equal(row.automaticRetryCycles, 1); assert.equal(row.nextAutomaticRetryAt, null);
  assert.equal(f.fetches(), 2); f.retries.check(); await f.settle(); assert.equal(f.fetches(), 2);
  assert.equal(fs.readdirSync(f.folder).length, 1);
  assert.equal(fs.readdirSync(newDestination).length, 0);
  assert.equal(row.destinationPath, f.folder);
});

test("automatic media backoff is bounded, respects paused groups and permits explicit manual retry", async context => {
  const f = fixture(context); f.downloader.receive(f.message); await f.settle();
  let row = f.store.recentDownloads()[0];
  const group = f.store.getGroup("111@g.us");
  f.store.saveGroup({ ...group, enabled: false }, 2000000);
  f.setNow(row.nextAutomaticRetryAt); f.retries.check(); assert.equal(f.fetches(), 1);
  f.store.saveGroup({ ...group, enabled: true }, 2100000);
  f.retries.check(); await f.settle();
  row = f.store.recentDownloads()[0]; assert.equal(row.automaticRetryCycles, 1);
  assert.equal(row.nextAutomaticRetryAt, f.now() + 600000);
  f.setNow(row.nextAutomaticRetryAt); f.retries.check(); await f.settle();
  row = f.store.recentDownloads()[0]; assert.equal(row.automaticRetryCycles, 2); assert.equal(row.nextAutomaticRetryAt, null);
  assert.equal(row.status, "failed"); assert.equal(f.fetches(), 3);
  f.store.retryFailed("invoice"); f.available(true); await f.downloader.kick(); await f.settle();
  assert.equal(f.store.getDownload("invoice").status, "saved");
});

test("identity mismatch, advertised oversize and invalid downloaded bytes never schedule automatic retries", async context => {
  const f = fixture(context);
  f.configuration.maximumDownloadAttempts = 3;
  for (const kind of ["identity", "adapter-identity", "size", "bytes"]) {
    const id = kind;
    const item = { ...f.message, id: { _serialized: id }, async downloadMedia() { return { filename: "x.pdf", data: "not-base64" }; } };
    if (kind === "size") item.rawData = { size: 99999999 };
    f.source.getMessage = async () => {
      if(kind === "adapter-identity") throw Object.assign(new Error("Identity validation blocked"), {code:"ATTACHMENT_IDENTITY_INVALID"});
      return kind === "identity" ? { ...item, from: "222@g.us" } : item;
    };
    f.store.addMessage({ messageId: id, groupId: "111@g.us", sentAt: 100, destinationPath: f.folder, relativeFolder: "" });
    await f.downloader.kick(); await f.settle();
    const row = f.store.recentDownloads().find(entry => entry.messageId === id);
    assert.equal(row.status, "failed"); assert.equal(row.nextAutomaticRetryAt, null);
    assert.equal(row.attempts, 1);
  }
  assert.equal(fs.readdirSync(f.folder).length, 0);
});

test("deferred retries yield to new live work and honor a disabled/reduced retry budget", async context => {
  const f = fixture(context); f.downloader.receive(f.message); await f.settle();
  f.setNow(f.store.recentDownloads()[0].nextAutomaticRetryAt);
  f.configuration.maximumAutomaticRetryCycles = 0;
  f.retries.check(); assert.equal(f.store.getDownload("invoice").status, "failed");
  f.configuration.maximumAutomaticRetryCycles = 2;
  assert.equal(f.store.queueDueMediaRetries(f.now(), 25, 2), 1);
  f.store.addMessage({ messageId: "new-live", groupId: "111@g.us", sentAt: 101, destinationPath: f.folder, relativeFolder: "" });
  assert.equal(f.store.nextPendingDownload().messageId, "new-live");
});

test("schema-4 migration snapshots and preserves rows/layout/periods while adding an empty retry schedule", async context => {
  const f = fixture(context);
  f.store.addMessage({ messageId: "accepted", groupId: "111@g.us", sentAt: 100, destinationPath: f.folder, relativeFolder: "" });
  const before = f.store.getDownload("accepted");
  const periods = f.store.database.prepare("SELECT * FROM monitoring_periods").all();
  // Make a genuine version-4 fixture by removing only the version-5 table.
  f.store.database.exec("DROP TABLE media_retry_schedule; PRAGMA user_version = 4");
  await f.reopen();
  assert.equal(f.store.database.prepare("PRAGMA user_version").get().user_version, 5);
  assert.deepEqual(f.store.getDownload("accepted"), before);
  assert.deepEqual(f.store.database.prepare("SELECT * FROM monitoring_periods").all(), periods);
  assert.equal(f.store.database.prepare("SELECT COUNT(*) AS n FROM media_retry_schedule").get().n, 0);
  const backup = new DatabaseSync(f.store.migrationBackupPath, { readOnly: true });
  try {
    assert.equal(backup.prepare("PRAGMA user_version").get().user_version, 4);
    assert.equal(backup.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
  } finally { backup.close(); }
});

test("a failed retry-schedule write rolls back the failure outcome rather than leaving a partial decision", context => {
  const f = fixture(context);
  f.store.addMessage({ messageId: "atomic", groupId: "111@g.us", sentAt: 100, destinationPath: f.folder, relativeFolder: "" });
  f.store.database.exec("CREATE TEMP TRIGGER fail_retry_write BEFORE INSERT ON media_retry_schedule BEGIN SELECT RAISE(ABORT, 'fixture failure'); END;");
  assert.throws(() => f.store.finishFailedDownload("atomic", {now:f.now(),delayMinutes:5,maximumCycles:2}), /fixture failure/);
  assert.equal(f.store.getDownload("atomic").status, "pending");
  assert.equal(f.store.database.prepare("SELECT COUNT(*) AS n FROM media_retry_schedule").get().n, 0);
  f.store.database.exec("DROP TRIGGER fail_retry_write");
  f.store.finishFailedDownload("atomic", {now:f.now(),delayMinutes:5,maximumCycles:2});
  assert.equal(f.store.getDownload("atomic").status, "failed");
});
