import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import test from "node:test";
import { BaileysConnection } from "./baileys-connection.js";
import { AttachmentIndex } from "./attachment-index.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { DownloadStore } from "../src/storage/download-store.js";
import { groupFolderName } from "../src/storage/safe-paths.js";

const selectedGroup = "1000@g.us";
const otherGroup = "2000@g.us";
const bytes = Buffer.from("harmless test attachment");
const timestamp = 1700000000;
const configuration = {
  maximumHistoryImportMessages: 10000, maximumRecoveryMessages: 2000,
  maximumFileSizeMegabytes: 1,
};

function document({ group = selectedGroup, id = "ABC", fromMe = false, ...media } = {}) {
  return {
    key: { remoteJid: group, id, fromMe, participant: "1001@s.whatsapp.net" },
    messageTimestamp: timestamp,
    message: { documentMessage: {
      directPath: "/v/t1/fake?key=fixture", fileName: "test.pdf", mimetype: "application/pdf",
      fileLength: bytes.length, mediaKey: Buffer.alloc(32), fileSha256: createHash("sha256").update(bytes).digest(), ...media,
    } },
  };
}

async function openFixture(t, download = async () => Readable.from([bytes]), selected = groupId => groupId === selectedGroup) {
  const stateFolder = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-pilot-test-"));
  const socket = {
    ev: new EventEmitter(), end() {}, logout: async () => {},
    groupFetchAllParticipating: async () => ({ valid: { id: selectedGroup, subject: "Sample" }, invalid: { id: "personal" } }),
  };
  const source = new BaileysConnection({ ...configuration, stateFolder }, {
    isSelectedGroup: selected, makeSocket: () => socket,
    readAuth: async () => ({ state: {}, saveCreds: async () => {} }), download,
  });
  t.after(async () => {
    await source.stop();
    fs.unlinkSync(path.join(stateFolder, "pilot-attachment-index.sqlite"));
    fs.rmdirSync(path.join(stateFolder, "baileys-auth"));
    fs.rmdirSync(stateFolder);
  });
  await source.connect();
  socket.ev.emit("connection.update", { connection: "open" });
  return { source, socket, stateFolder };
}

test("only exact selected group attachments enter the live and historical adapter", async t => {
  const { source, socket } = await openFixture(t);
  const live = [];
  source.on("message", message => live.push(message));
  socket.ev.emit("messages.upsert", {
    messages: [document(), document({ group: otherGroup }), document({ id: "OUT", fromMe: true })], type: "notify",
  });
  socket.ev.emit("messages.upsert", { messages: [document({ id: "UNSOLICITED" })], type: "notify", requestId: "foreign" });
  socket.ev.emit("messaging-history.set", { messages: [document({ id: "OLDER" }), document({ group: otherGroup })] });
  assert.equal(live.length, 2);
  assert.equal(live[0].from, selectedGroup);
  assert.equal(live[1].to, selectedGroup);
  assert.deepEqual(await source.listGroups(), [{ groupId: selectedGroup, groupName: "Sample" }]);
  const history = await source.fetchHistory(selectedGroup, { since: timestamp, limit: 100 });
  assert.equal(history.messages.length, 3);
  assert.equal(history.boundaryReached, false);
  await assert.rejects(source.fetchHistory(otherGroup, { since: 0, limit: 100 }));
  const message = await source.getMessage(live[0].id._serialized);
  assert.equal((await message.downloadMedia()).data, bytes.toString("base64"));
});

test("invalid paths, corrupted content and oversized media cannot publish", async t => {
  const { source } = await openFixture(t, async () => Readable.from([Buffer.alloc(1024 * 1024 + 1)]));
  assert.equal(source.attachment(document({ directPath: "@example.invalid/file" })), undefined);
  assert.equal(source.attachment(document({ directPath: "/v/\\@example.invalid/file?key=x" })), undefined);
  const viewOnce = document();
  viewOnce.message = { ephemeralMessage: { message: { viewOnceMessageV2: { message: viewOnce.message } } } };
  assert.equal(source.attachment(viewOnce), undefined);
  await assert.rejects(source.downloadable(source.attachment(document())).downloadMedia(), /size limit/);
  await assert.rejects(source.downloadable(source.attachment(document({ fileLength: 2000000 }))).downloadMedia(), /size limit/);
  const { source: corrupt } = await openFixture(t, async () => Readable.from([Buffer.from("corrupt")]));
  await assert.rejects(corrupt.downloadable(corrupt.attachment(document())).downloadMedia(), { code: "ATTACHMENT_IDENTITY_INVALID" });
});

test("adapter events publish through the real inbox with group-local duplicates and pause exclusion", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pilot-inbox-publish-"));
  const store = new DownloadStore(path.join(root, "inbox.sqlite"));
  const { source, socket, stateFolder } = await openFixture(t, undefined, id => Boolean(store.getGroup(id)?.linked));
  const downloader = new AttachmentDownloader({ store, source, configuration: {
    ...configuration, downloadFolder: path.join(root, "downloads"), timeZone: "Asia/Kolkata",
    maximumDownloadAttempts: 1, retryDelaySeconds: 1,
  } });
  t.after(async () => {
    await downloader.stop();
    store.close();
    fs.rmSync(root, { recursive: true });
  });
  for (const groupId of [selectedGroup, otherGroup]) {
    store.saveGroup({
      groupId, groupName: "Same name", clientName: "Same name",
      folderName: groupFolderName("Same name", groupId), enabled: true,
    }, (timestamp - 10) * 1000);
  }
  source.on("message", message => downloader.receive(message));
  socket.ev.emit("messages.upsert", { type: "notify", messages: [
    document(), document({ id: "DUP" }), document({ group: otherGroup }),
  ] });
  while (downloader.running) await downloader.running;
  assert.equal(store.summary().saved, 2);
  assert.equal(store.summary().duplicate, 1);
  store.saveGroup({ ...store.getGroup(selectedGroup), enabled: false }, timestamp * 1000);
  socket.ev.emit("messages.upsert", { type: "notify", messages: [document({ id: "PAUSED" })] });
  assert.equal(store.recentDownloads().length, 3);

  const indexAfterRestart = new AttachmentIndex(stateFolder, 10000);
  try {
    const [oldest] = indexAfterRestart.history(otherGroup, timestamp, 100);
    assert.equal(oldest.groupId, otherGroup);
    assert.equal(oldest.timestamp, timestamp);
    assert.equal(indexAfterRestart.history(selectedGroup, timestamp, 100).length, 3);
  } finally { indexAfterRestart.close(); }
});
