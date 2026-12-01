import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { normalizeBlockedNumbers, phoneNumberFromJid } from "../src/whatsapp/sender-identity.js";
import { WhatsAppConnection } from "../src/whatsapp/whatsapp-connection.js";

const blockedNumber = "919876543210";

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-sender-rules-"));
  const file = path.join(root, "inbox.sqlite");
  const store = new DownloadStore(file);
  const configuration = { downloadFolder: path.join(root, "downloads"), timeZone: "UTC",
    maximumDownloadAttempts: 1, maximumFileSizeMegabytes: 1, retryDelaySeconds: 1 };
  const groups = ["111", "222"].map(id => ({
    groupId: id + "@g.us", clientName: id, groupName: id, folderName: id,
  }));
  for (const group of groups) store.saveGroup(group, 100000);
  const messages = new Map();
  let mediaCalls = 0;
  const source = { isReady: () => true, sessionVersion: 1,
    getMessage: async id => messages.get(id) };
  const downloader = new AttachmentDownloader({ store, source, configuration });
  t.after(async () => {
    await downloader.stop();
    store.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  function message(id, group = groups[0], author = blockedNumber + "@s.whatsapp.net") {
    const value = { id: { _serialized: id }, from: group.groupId, timestamp: 110,
      author, hasMedia: true, type: "document", downloadMedia: async () => {
        mediaCalls++;
        return { filename: id + ".pdf", mimetype: "application/pdf",
          data: Buffer.from("fixture " + id).toString("base64") };
      } };
    messages.set(id, value);
    return value;
  }
  async function drain() { while (downloader.running) await downloader.running; }
  return { root, file, store, source, downloader, groups, message, drain, mediaCalls: () => mediaCalls };
}

test("sender rules normalize full international numbers and never interpret LIDs as numbers", () => {
  assert.deepEqual(normalizeBlockedNumbers(["+91 98765 43210", blockedNumber]), [blockedNumber]);
  for (const invalid of [["09876543210"], ["123"], ["1234567@g.us"], [12345678], ["+91abc12345678"], "919876543210"])
    assert.throws(() => normalizeBlockedNumbers(invalid));
  assert.throws(() => normalizeBlockedNumbers(Array(101).fill(blockedNumber)));
  assert.equal(phoneNumberFromJid(blockedNumber + ":7@s.whatsapp.net"), blockedNumber);
  assert.equal(phoneNumberFromJid(blockedNumber + "@lid"), null);
});

test("browser sender resolution uses phone JIDs or the matching authenticated LID mapping", async () => {
  const lid = "123456789012345@lid";
  const client = {
    info: { wid: { _serialized: blockedNumber + "@c.us" } },
    getContactLidAndPhone: async () => [{ lid, pn: blockedNumber + "@c.us" }],
  };
  const resolve = message => WhatsAppConnection.prototype.resolveSenderPhone.call({ client }, message);
  assert.equal(await resolve({ author: blockedNumber + "@c.us" }), blockedNumber);
  assert.equal(await resolve({ author: { _serialized: lid } }), blockedNumber);
  assert.equal(await resolve({ fromMe: true }), blockedNumber);
  assert.equal(await resolve({ author: "111111111111111@lid" }), null);
});

test("one group's block applies to live, imported and retry work while another group still saves", async t => {
  const f = fixture(t);
  const groupId = f.groups[0].groupId;
  f.store.setBlockedSenderNumbers(groupId, ["+" + blockedNumber]);
  f.downloader.receive(f.message("blocked"));
  f.downloader.receive(f.message("other-group", f.groups[1]));
  f.downloader.receive(f.message("allowed", f.groups[0], "919876543211@c.us"));
  await f.drain();
  assert.equal(f.store.getDownload("blocked").status, "failed");
  assert.match(f.store.getDownload("blocked").error, /Download blocked/);
  assert.equal(f.store.getDownload("other-group").status, "saved");
  assert.equal(f.store.getDownload("allowed").status, "saved");
  assert.equal(f.mediaCalls(), 2);
  const job = f.store.createHistoryImport({ groupId, startDate: "1970-01-01", endDate: "1970-01-01",
    timeZone: "UTC", since: 1, before: 90, messageLimit: 100, destinationPath: path.join(f.root, "imports") });
  f.store.updateHistoryImport(job.importId, "scanning", "fixture");
  const historical = f.message("historical");
  historical.timestamp = 50;
  f.downloader.receiveImported(historical, job.importId);
  await f.drain();
  assert.equal(f.store.getDownload("historical").status, "failed");
  assert.equal(f.mediaCalls(), 2);
  f.store.retryFailed("blocked");
  await f.downloader.kick();
  assert.equal(f.mediaCalls(), 2);
  assert.equal(f.store.database.prepare("SELECT COUNT(*) AS count FROM media_retry_schedule WHERE nextAttemptAt IS NOT NULL").get().count, 0);
  f.store.setBlockedSenderNumbers(groupId, []);
  f.store.retryFailed("blocked");
  await f.downloader.kick();
  assert.equal(f.store.getDownload("blocked").status, "saved");
  assert.equal(f.mediaCalls(), 3);
});

test("unresolved senders are held only for groups with rules, including old accepted queue records", async t => {
  const f = fixture(t);
  f.store.setBlockedSenderNumbers(f.groups[0].groupId, [blockedNumber]);
  const missing = f.message("unknown", f.groups[0], "123456789012345@lid");
  f.store.addMessage({ messageId: "unknown", groupId: f.groups[0].groupId, sentAt: 110 });
  await f.downloader.kick();
  assert.equal(f.store.getDownload("unknown").status, "failed");
  assert.match(f.store.getDownload("unknown").error, /could not be verified/);
  assert.equal(f.mediaCalls(), 0);
  f.downloader.receive(f.message("unrestricted", f.groups[1], missing.author));
  await f.drain();
  assert.equal(f.store.getDownload("unrestricted").status, "saved");
});

test("a block saved during media retrieval prevents publication and keeps already saved files", async t => {
  const f = fixture(t);
  f.downloader.receive(f.message("saved"));
  await f.drain();
  const saved = f.store.getDownload("saved");
  const oldBytes = fs.readFileSync(path.join(saved.destinationPath, saved.filePath));
  let release;
  let entered;
  const waiting = new Promise(resolve => { entered = resolve; });
  const message = f.message("in-flight");
  const download = message.downloadMedia;
  message.downloadMedia = async () => {
    entered();
    await new Promise(resolve => { release = resolve; });
    return download();
  };
  f.downloader.receive(message);
  await waiting;
  f.store.setBlockedSenderNumbers(f.groups[0].groupId, [blockedNumber]);
  release();
  await f.drain();
  assert.equal(f.store.getDownload("in-flight").status, "failed");
  assert.equal(f.store.getDownload("in-flight").filePath, null);
  assert.equal(f.store.getDownload("saved").status, "saved");
  assert.deepEqual(fs.readFileSync(path.join(saved.destinationPath, saved.filePath)), oldBytes);
});

test("a disconnect during sender lookup retains accepted work without spending a media attempt", async t => {
  const f = fixture(t);
  f.store.setBlockedSenderNumbers(f.groups[0].groupId, [blockedNumber]);
  let release;
  let entered;
  let connected = true;
  const started = new Promise(resolve => { entered = resolve; });
  f.source.isReady = () => connected;
  f.source.resolveSenderPhone = async () => {
    entered();
    return new Promise(resolve => { release = resolve; });
  };
  f.downloader.receive(f.message("interrupted", f.groups[0], "919876543211@c.us"));
  await started;
  connected = false;
  release("919876543211");
  await f.drain();
  assert.equal(f.store.getDownload("interrupted").status, "pending");
  assert.equal(f.store.getDownload("interrupted").attempts, 0);
  assert.equal(f.mediaCalls(), 0);
  f.source.resolveSenderPhone = async () => "919876543211";
  connected = true;
  await f.downloader.kick();
  assert.equal(f.store.getDownload("interrupted").status, "saved");
});

test("schema 5 upgrade creates a consistent snapshot and persists group-specific sender rules across restart", async t => {
  const f = fixture(t);
  f.store.addMessage({ messageId: "pending", groupId: f.groups[0].groupId, sentAt: 110 });
  f.store.database.exec("DROP TABLE blocked_senders; PRAGMA user_version = 5");
  const upgraded = new DownloadStore(f.file);
  try {
    assert.equal(upgraded.database.prepare("PRAGMA user_version").get().user_version, 6);
    const backup = new DatabaseSync(upgraded.migrationBackupPath, { readOnly: true });
    try {
      assert.equal(backup.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
      assert.equal(backup.prepare("PRAGMA user_version").get().user_version, 5);
      assert.equal(backup.prepare("SELECT status FROM downloads WHERE messageId = 'pending'").get().status, "pending");
      assert.equal(backup.prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE name = 'blocked_senders'").get().count, 0);
    } finally { backup.close(); }
    assert.deepEqual(upgraded.blockedSenderNumbers(f.groups[0].groupId), []);
    upgraded.setBlockedSenderNumbers(f.groups[0].groupId, [blockedNumber]);
    assert.throws(() => upgraded.setBlockedSenderNumbers(f.groups[0].groupId, ["invalid"]));
    assert.throws(() => upgraded.setBlockedSenderNumbers("333@g.us", [blockedNumber]));
    assert.deepEqual(upgraded.blockedSenderNumbers(f.groups[0].groupId), [blockedNumber]);
  } finally { upgraded.close(); }
  const reopened = new DownloadStore(f.file);
  try {
    assert.deepEqual(reopened.blockedSenderNumbers(f.groups[0].groupId), [blockedNumber]);
    assert.deepEqual(reopened.blockedSenderNumbers(f.groups[1].groupId), []);
    assert.equal(reopened.migrationBackupPath, null);
  } finally { reopened.close(); }
});
