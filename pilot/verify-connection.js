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
import { ProtocolVersion, verifiedProtocolVersion } from "./protocol-version.js";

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
    fs.rmSync(path.join(stateFolder, "whatsapp-protocol.json"), { force: true });
    fs.rmdirSync(path.join(stateFolder, "baileys-auth"));
    fs.rmdirSync(stateFolder);
  });
  await source.connect();
  socket.ev.emit("connection.update", { connection: "open" });
  return { source, socket, stateFolder };
}

test("sender identity resolves phone and LID participants and survives indexed history", async t => {
  const { source, socket } = await openFixture(t);
  const phone = "919876543210";
  const lid = "123456789012345@lid";
  socket.signalRepository = { lidMapping: { getPNForLID: async id => id === lid ? phone + "@s.whatsapp.net" : null } };
  socket.user = { id: phone + ":2@s.whatsapp.net" };
  const record = document();
  record.key.participant = lid;
  record.key.participantAlt = phone + "@s.whatsapp.net";
  source.acceptMessages([record]);
  const [message] = source.index.history(selectedGroup, 0, 10);
  assert.equal(await source.resolveSenderPhone(source.downloadable(message)), phone);
  const legacy = { ...message };
  delete legacy.participant;
  delete legacy.participantAlt;
  assert.equal(await source.resolveSenderPhone(source.downloadable(legacy)), phone);
  assert.equal(await source.resolveSenderPhone({ author: phone + ":3@s.whatsapp.net" }), phone);
  assert.equal(await source.resolveSenderPhone({ author: "111111111111111@lid" }), null);
  assert.equal(await source.resolveSenderPhone({ fromMe: true }), phone);
  assert.equal(await source.resolveSenderPhone({ author: phone + "@s.whatsapp.net", participantAlt: "919876543211@s.whatsapp.net" }), null);
  assert.equal(await source.resolveSenderPhone({ author: undefined, participantAlt: phone + "@s.whatsapp.net" }), null);
});

test("only exact selected group attachments enter the live and historical adapter", async t => {
  const { source, socket } = await openFixture(t);
  const textOnly = document();
  textOnly.message = { conversation: "Fixture plain text" };
  assert.equal(source.attachment(textOnly), undefined);
  const captioned = source.attachment(document({ caption: "Fixture attachment caption" }));
  assert.doesNotMatch(JSON.stringify(captioned), /Fixture attachment caption/);
  const live = [];
  source.on("message", message => live.push(message));
  socket.ev.emit("messages.upsert", {
    messages: [document(), document({ group: otherGroup }), document({ id: "OUT", fromMe: true })], type: "notify",
  });
  socket.ev.emit("messages.upsert", { messages: [document({ id: "UNSOLICITED" })], type: "notify", requestId: "foreign" });
  socket.ev.emit("messaging-history.set", { messages: [document({ id: "OLDER" }), document({ group: otherGroup })] });
  assert.equal(live.length, 3);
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

test("disconnect diagnostics record only the protocol code and a transient close can reconnect", async t => {
  const { source, socket } = await openFixture(t);
  const events = [];
  source.configuration.diagnostics = { record: (event, fields) => events.push({ event, fields }) };
  socket.ev.emit("connection.update", { connection: "close",
    lastDisconnect: { error: { output: { statusCode: 408 }, message: "SECRET TOKEN" } } });
  assert.equal(source.status.state, "disconnected");
  assert.deepEqual(events[0], { event: "connection_closed", fields: { disconnectCode: 408 } });
  await source.connect();
  assert.equal(source.status.state, "connecting");
  socket.ev.emit("connection.update", { connection: "close",
    lastDisconnect: { error: { output: { statusCode: 401 } } } });
  assert.equal(source.status.state, "linkRequired");
  await source.connect();
  assert.equal(source.status.state, "connecting");
  assert.doesNotMatch(JSON.stringify(events), /SECRET/);
});

test("a protocol rejection refreshes on reconnect, persists a successful version and preserves credentials", async t => {
  const { source, socket, stateFolder } = await openFixture(t);
  let lookups = 0;
  let selected;
  source.protocol = new ProtocolVersion(source.configuration, {
    fetchVersion: async () => { lookups++; return { isLatest: true, version: [2, 3000, 1056665814] }; },
  });
  source.makeSocket = options => { selected = options.version; return socket; };
  const credentialsFile = path.join(stateFolder, "baileys-auth/fixture.json");
  fs.writeFileSync(credentialsFile, '{"fixture":true}');
  t.after(() => fs.rmSync(credentialsFile, { force: true }));
  await source.updateConnection(socket, { connection: "close",
    lastDisconnect: { error: { output: { statusCode: 405 } } } });
  await source.connect();
  assert.equal(lookups, 1);
  assert.deepEqual(selected, [2, 3000, 1056665814]);
  await source.updateConnection(socket, { connection: "open" });
  const reopened = new ProtocolVersion(source.configuration);
  assert.deepEqual(await reopened.select(), [2, 3000, 1056665814]);
  assert.equal(fs.readFileSync(credentialsFile, "utf8"), '{"fixture":true}');
  fs.unlinkSync(credentialsFile);
});

test("protocol refresh fails closed on invalid data, uses a cooldown and respects an explicit override", async t => {
  const stateFolder = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-version-test-"));
  t.after(() => fs.rmSync(stateFolder, { recursive: true, force: true }));
  let lookups = 0;
  let now = 0;
  const protocol = new ProtocolVersion({ stateFolder }, { now: () => now,
    fetchVersion: async () => { lookups++; return { isLatest: true, version: [2, 3000, -1] }; } });
  assert.deepEqual(await protocol.select(), verifiedProtocolVersion);
  assert.equal(lookups, 0);
  protocol.reject();
  await assert.rejects(() => protocol.select(), /No newer/);
  await assert.rejects(() => protocol.select(), /shortly/);
  assert.equal(lookups, 1);
  now = 300001;
  protocol.fetchVersion = async () => { throw new Error("Fixture unavailable"); };
  await assert.rejects(() => protocol.select(), /Fixture unavailable/);
  const configured = new ProtocolVersion({ stateFolder, whatsappWebVersion: [2, 3000, 1000000000] });
  assert.deepEqual(await configured.select(), [2, 3000, 1000000000]);
  configured.reject();
  await assert.rejects(() => configured.select(), /configured/);
});

test("protocol cache ignores corrupt records and rejects linked cache files", async t => {
  const stateFolder = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-version-cache-test-"));
  t.after(() => fs.rmSync(stateFolder, { recursive: true, force: true }));
  const cache = path.join(stateFolder, "whatsapp-protocol.json");
  fs.writeFileSync(cache, "invalid");
  const protocol = new ProtocolVersion({ stateFolder });
  assert.deepEqual(await protocol.select(), verifiedProtocolVersion);
  protocol.confirm();
  assert.deepEqual(JSON.parse(fs.readFileSync(cache, "utf8")).version, verifiedProtocolVersion);
  fs.unlinkSync(cache);
  const other = path.join(stateFolder, "other");
  fs.mkdirSync(other);
  fs.symlinkSync(other, cache, process.platform === "win32" ? "junction" : "dir");
  const linked = new ProtocolVersion({ stateFolder });
  assert.deepEqual(await linked.select(), verifiedProtocolVersion);
  linked.confirm();
  assert.equal(fs.lstatSync(cache).isSymbolicLink(), true);
});

test("protocol lookup aborts at its timeout instead of leaving connection initialization pending", async t => {
  const stateFolder = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-version-timeout-"));
  t.after(() => fs.rmSync(stateFolder, { recursive: true, force: true }));
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let signal;
  const protocol = new ProtocolVersion({ stateFolder }, {
    fetchVersion: options => { signal = options.signal; return new Promise(() => {}); },
  });
  protocol.reject();
  const selecting = protocol.select();
  t.mock.timers.tick(8000);
  await assert.rejects(selecting, /No newer/);
  assert.equal(signal.aborted, true);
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
  socket.ev.emit("messages.upsert", { type: "append", messages: [
    document(), document({ id: "DUP" }), document({ group: otherGroup }),
  ] });
  while (downloader.running) await downloader.running;
  assert.equal(store.summary().saved, 2);
  assert.equal(store.summary().duplicate, 1);
  socket.ev.emit("messaging-history.set", { messages: [document({ id: "LATEHISTORY" })] });
  while (downloader.running) await downloader.running;
  assert.equal(store.summary().duplicate, 2);
  store.saveGroup({ ...store.getGroup(selectedGroup), enabled: false }, timestamp * 1000);
  socket.ev.emit("messages.upsert", { type: "notify", messages: [document({ id: "PAUSED" })] });
  assert.equal(store.recentDownloads().length, 4);

  const indexAfterRestart = new AttachmentIndex(stateFolder, 10000);
  try {
    const [oldest] = indexAfterRestart.history(otherGroup, timestamp, 100);
    assert.equal(oldest.groupId, otherGroup);
    assert.equal(oldest.timestamp, timestamp);
    assert.equal(indexAfterRestart.history(selectedGroup, timestamp, 100).length, 4);
  } finally { indexAfterRestart.close(); }
});

test("offline attachments queue during sync and late batches obey monitoring periods without a manual search", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pilot-offline-gap-"));
  const store = new DownloadStore(path.join(root, "inbox.sqlite"));
  const { source, socket } = await openFixture(t, undefined, id => Boolean(store.getGroup(id)?.linked));
  const group = { groupId: selectedGroup, groupName: "Sample", clientName: "Sample", folderName: "sample", enabled: true };
  store.saveGroup(group, (timestamp - 10) * 1000);
  store.saveGroup({ ...group, enabled: false }, (timestamp + 5) * 1000);
  store.saveGroup(group, (timestamp + 15) * 1000);
  const downloader = new AttachmentDownloader({ store, source, configuration: {
    ...configuration, downloadFolder: path.join(root, "downloads"), timeZone: "Asia/Kolkata",
    maximumDownloadAttempts: 1, retryDelaySeconds: 1,
  } });
  t.after(async () => {
    await downloader.stop(); store.close();
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    fs.rmSync(root, { recursive: true });
  });
  source.on("message", message => downloader.receive(message));
  source.setStatus("syncing", "Fixture");
  const beforeMonitoring = document({ id: "BEFORE" }); beforeMonitoring.messageTimestamp = timestamp - 20;
  const inPause = document({ id: "PAUSED" }); inPause.messageTimestamp = timestamp + 10;
  const normal = document({ id: "SYNC" });
  socket.ev.emit("messages.upsert", { type: "append", messages: [normal, beforeMonitoring, inPause] });
  assert.equal(store.recentDownloads().length, 1);
  assert.equal(store.summary().pending, 1);
  source.setStatus("ready", "Fixture");
  await downloader.kick();
  const late = document({ id: "LATE" }); late.messageTimestamp = timestamp + 20;
  socket.ev.emit("messaging-history.set", { messages: [late] });
  while (downloader.running) await downloader.running;
  assert.equal(store.summary().saved, 1);
  assert.equal(store.summary().duplicate, 1);
  assert.equal(store.summary().pending, 0);
  store.saveGroup({ ...group, linked: false, enabled: false }, (timestamp + 30) * 1000);
  socket.ev.emit("messages.upsert", { type: "append", messages: [document({ id: "UNLINKED" })] });
  assert.equal(store.recentDownloads().length, 2);
});
