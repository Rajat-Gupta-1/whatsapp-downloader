import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { HistoryRecovery } from "../src/services/history-recovery.js";

test("reopening after an office/weekend shutdown recovers enabled-period files and accepted work without importing paused history", async context => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-overnight-"));
  const file = path.join(root, "test.sqlite");
  const stamp = date => Date.parse(date) / 1000;
  let store = new DownloadStore(file);
  store.saveGroup({ groupId: "111@g.us", groupName: "Client", clientName: "Client", folderName: "client" }, Date.parse("2026-01-01T09:00:00Z"));
  store.saveGroup({ groupId: "222@g.us", groupName: "Paused", clientName: "Paused", folderName: "paused" }, Date.parse("2026-01-01T09:00:00Z"));
  store.saveGroup({ ...store.getGroup("222@g.us"), enabled: false }, Date.parse("2026-01-01T18:00:00Z"));
  store.recordRecovery("111@g.us", { status: "checked", checkedThrough: stamp("2026-01-01T18:00:00Z") });
  store.addMessage({ messageId: "accepted-before-close", groupId: "111@g.us", sentAt: stamp("2026-01-01T17:30:00Z"), relativeFolder: "" });
  store.close();
  store = new DownloadStore(file);
  const messages = [
    ["accepted-before-close", "2026-01-01T17:30:00Z"],
    ["after-office", "2026-01-01T20:30:00Z"],
    ["weekend", "2026-01-02T18:00:00Z"],
  ].map(([id, date]) => ({ id: { _serialized: id }, from: "111@g.us", type: "document", hasMedia: true,
    timestamp: stamp(date), async downloadMedia() { return { filename: "invoice.pdf", data: Buffer.from(id).toString("base64") }; } }));
  const calls = [];
  const source = { isReady: () => true, async getMessage(id) { return messages.find(message => message.id._serialized === id); },
    async fetchHistory(groupId, options) { calls.push({ groupId, ...options }); return { messages, boundaryReached: true }; } };
  const configuration = { downloadFolder: path.join(root, "downloads"), timeZone: "UTC", maximumDownloadAttempts: 1,
    maximumFileSizeMegabytes: 1, retryDelaySeconds: 1, maximumRecoveryMessages: 200, recoveryIntervalSeconds: 30 };
  const downloader = new AttachmentDownloader({ store, source, configuration });
  const recovery = new HistoryRecovery({ store, source, downloader, configuration, now: () => Date.parse("2026-01-03T09:00:00Z") });
  context.after(async () => {
    await recovery.stop(); await downloader.stop(); store.close();
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith("inbox-overnight-"));
    fs.rmSync(root, { recursive: true, force: true });
  });
  await recovery.run(); await downloader.kick(); while (downloader.running) await downloader.running;
  assert.equal(store.summary().saved, 3);
  assert.equal(calls[0].groupId, "111@g.us");
  assert.equal(calls[0].since, stamp("2026-01-01T18:00:00Z") - 1);
  assert.equal(calls.length, 1);
  assert.equal(store.isEligible("111@g.us", stamp("2026-01-02T18:00:00Z")), true);
  assert.equal(store.isEligible("222@g.us", stamp("2026-01-02T18:00:00Z")), false);
  assert.equal(store.historyImports().length, 0);
  await recovery.run(); while (downloader.running) await downloader.running;
  assert.equal(store.summary().saved, 3);
  assert.equal(store.getRecoveryState("111@g.us").status, "checked");
});
