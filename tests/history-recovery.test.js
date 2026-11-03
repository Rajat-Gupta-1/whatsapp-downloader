import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { HistoryRecovery } from "../src/services/history-recovery.js";

const groupId = "111@g.us";
function fixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-recovery-"));
  const store = new DownloadStore(path.join(root, "inbox.sqlite"));
  store.saveGroup(
    {
      groupId,
      groupName: "First",
      clientName: "First",
      folderName: "First__111",
    },
    100000,
  );
  const messages = [];
  const calls = [];
  const source = {
    isReady: () => true,
    getMessage: async (id) =>
      messages.find((message) => message.id._serialized === id),
    fetchHistory: async (id, options) => {
      calls.push({ id, ...options });
      return { messages, boundaryReached: true };
    },
  };
  const configuration = {
    downloadFolder: path.join(root, "downloads"),
    timeZone: "Asia/Kolkata",
    maximumFileSizeMegabytes: 1,
    maximumDownloadAttempts: 1,
    retryDelaySeconds: 1,
    maximumRecoveryMessages: 200,
    recoveryIntervalSeconds: 30,
  };
  const downloader = new AttachmentDownloader({ store, source, configuration });
  let now = 200000;
  const recovery = new HistoryRecovery({
    store,
    source,
    downloader,
    configuration,
    now: () => now,
  });
  function add(id, timestamp = 120, from = groupId) {
    const message = {
      from,
      timestamp,
      fromMe: false,
      hasMedia: true,
      type: "document",
      id: { _serialized: id },
      downloadMedia: async () => ({
        data: Buffer.from(id).toString("base64"),
        filename: "invoice.pdf",
      }),
    };
    messages.push(message);
    return message;
  }
  async function run() {
    await recovery.run();
    while (downloader.running) await downloader.running;
  }
  context.after(async () => {
    await recovery.stop();
    await downloader.stop();
    store.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  return {
    store,
    source,
    configuration,
    downloader,
    recovery,
    messages,
    calls,
    add,
    run,
    setNow: (value) => {
      now = value;
    },
  };
}

test("recovery queues missed files, overlaps checkpoints and deduplicates repeated same-second messages", async (context) => {
  const f = fixture(context);
  f.add("first", 199);
  f.add("second", 199);
  await f.run();
  assert.equal(f.store.summary().saved, 2);
  assert.equal(f.store.getRecoveryState(groupId).checkedThrough, 199);
  f.add("late-same-second", 199);
  f.setNow(201000);
  await f.run();
  assert.equal(f.calls[1].since, 198);
  assert.equal(f.store.summary().saved, 3);
  assert.equal(f.store.getRecoveryState(groupId).checkedThrough, 200);
});

test("incomplete history still queues exposed eligible files without advancing the checkpoint", async (context) => {
  const f = fixture(context);
  f.add("available");
  f.source.fetchHistory = async () => ({
    messages: f.messages,
    boundaryReached: false,
    detail: "History limit reached.",
  });
  await f.run();
  assert.equal(f.store.summary().saved, 1);
  assert.equal(f.store.getRecoveryState(groupId).checkedThrough, null);
  assert.equal(f.store.getRecoveryState(groupId).status, "incomplete");
});

test("partial enqueue failure retains checkpoint and retry does not duplicate earlier accepted files", async (context) => {
  const f = fixture(context);
  f.add("first");
  f.add("second");
  const receive = f.downloader.receive.bind(f.downloader);
  f.downloader.receive = (message) => {
    if (message.id._serialized === "second")
      throw new Error("simulated queue interruption");
    receive(message);
  };
  await f.run();
  assert.equal(f.store.getRecoveryState(groupId).status, "failed");
  assert.equal(f.store.getRecoveryState(groupId).checkedThrough, null);
  f.downloader.receive = receive;
  await f.run();
  assert.equal(f.store.summary().saved, 2);
  assert.equal(f.store.recentDownloads().length, 2);
  assert.equal(f.store.getRecoveryState(groupId).checkedThrough, 199);
});

test("recovery rejects foreign messages, preserves successful coverage on errors and continues another group", async (context) => {
  const f = fixture(context);
  f.store.recordRecovery(groupId, { status: "checked", checkedThrough: 110 });
  f.store.saveGroup(
    {
      groupId: "222@g.us",
      groupName: "Second",
      clientName: "Second",
      folderName: "Second__222",
    },
    100000,
  );
  const foreign = f.add("wrong-group", 120, "222@g.us");
  f.source.fetchHistory = async (id) => ({
    messages: id === groupId ? [foreign] : [],
    boundaryReached: true,
  });
  await f.run();
  assert.equal(f.store.getRecoveryState(groupId).status, "failed");
  assert.equal(f.store.getRecoveryState(groupId).checkedThrough, 110);
  assert.equal(f.store.getRecoveryState("222@g.us").status, "checked");
  assert.equal(f.store.recentDownloads().length, 0);
});

test("recovery excludes pre-monitoring and paused periods while accepting earlier enabled files after resume", async (context) => {
  const f = fixture(context);
  const group = f.store.getGroup(groupId);
  f.store.saveGroup({ ...group, enabled: false }, 130000);
  f.store.saveGroup({ ...group, enabled: true }, 160000);
  f.add("before", 99);
  f.add("old-enabled", 120);
  f.add("paused", 150);
  f.add("new-enabled", 170);
  await f.run();
  assert.equal(f.store.summary().saved, 2);
  assert.equal(f.store.getDownload("before"), undefined);
  assert.equal(f.store.getDownload("paused"), undefined);
});

test("concurrent triggers share one recovery run and disconnect retains the old checkpoint", async (context) => {
  const f = fixture(context);
  let release;
  let requests = 0;
  f.source.fetchHistory = () => {
    requests++;
    return new Promise((resolve) => {
      release = resolve;
    });
  };
  const first = f.recovery.run();
  const second = f.recovery.run();
  assert.equal(first, second);
  assert.equal(requests, 1);
  f.source.isReady = () => false;
  release({ messages: [], boundaryReached: true });
  await first;
  assert.equal(f.store.getRecoveryState(groupId).status, "incomplete");
  assert.equal(f.store.getRecoveryState(groupId).checkedThrough, null);
});
