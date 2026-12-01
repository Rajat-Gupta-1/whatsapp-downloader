import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DiagnosticLog } from "../src/diagnostics/diagnostic-log.js";
import { copyDiagnosticLogs } from "../src/diagnostics/share-diagnostics.js";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";

function fixture(t, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-diagnostic-test-"));
  const log = new DiagnosticLog({ stateFolder: root, version: "1.8.1", ...options });
  t.after(() => { log.stop(); fs.rmSync(root, { recursive: true, force: true }); });
  return { root, log };
}

test("diagnostics keep only approved fields, stable opaque references and bounded rotating files", t => {
  const { root, log } = fixture(t, { byteLimit: 800 });
  const reference = log.reference("secret-client-group");
  log.record("download_saved", { group: reference, bytes: 80, name: "private-invoice.pdf",
    message: "message-secret", qr: "SECRET QR", error: "https://private-url", phone: "919876543210" });
  const first = fs.readFileSync(path.join(log.folder, "events.jsonl"), "utf8");
  assert.doesNotMatch(first, /private|SECRET|919876543210|secret/);
  assert.equal(JSON.parse(first).group, reference);
  const resumed = new DiagnosticLog({ stateFolder: root, version: "1.8.1" });
  assert.equal(resumed.reference("secret-client-group"), reference);
  assert.equal(resumed.supportId, log.supportId);
  resumed.stop();
  for (let i = 0; i < 30; i++) log.record("heartbeat", { pending: i });
  const files = fs.readdirSync(log.folder).filter(name => name.endsWith(".jsonl"));
  assert.equal(files.length, 4);
  for (const name of files) {
    const bytes = fs.readFileSync(path.join(log.folder, name), "utf8");
    assert.ok(Buffer.byteLength(bytes) <= 800);
    for (const line of bytes.trim().split("\n")) assert.equal(JSON.parse(line).version, "1.8.1");
  }
  assert.equal(log.status().localState, "ready");
});

test("share transfer copies only diagnostic allowlist to the computer support folder", t => {
  const { root, log } = fixture(t);
  log.record("connection_closed", { disconnectCode: 401, qr: "SECRET" });
  const localFile = path.join(log.folder, "events.jsonl");
  const tampered = JSON.parse(fs.readFileSync(localFile, "utf8"));
  tampered.qr = "SECRET QR COPIED INTO AN OTHERWISE VALID RECORD";
  fs.writeFileSync(localFile, JSON.stringify(tampered) + "\n");
  fs.writeFileSync(path.join(log.folder, "creds.json"), "SECRET LOGIN");
  const share = path.join(root, "share");
  copyDiagnosticLogs(log.folder, share, log.supportId);
  const files = fs.readdirSync(path.join(share, log.supportId));
  assert.deepEqual(files, ["events.jsonl"]);
  assert.match(fs.readFileSync(path.join(share, log.supportId, files[0]), "utf8"), /401/);
  assert.doesNotMatch(fs.readFileSync(path.join(share, log.supportId, files[0]), "utf8"), /SECRET/);
  assert.throws(() => copyDiagnosticLogs(log.folder, share, "../escape"));
  const other = path.join(root, "other");
  fs.mkdirSync(other);
  fs.unlinkSync(path.join(share, log.supportId, files[0]));
  fs.symlinkSync(other, path.join(share, log.supportId, files[0]), process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => copyDiagnosticLogs(log.folder, share, log.supportId));
});

test("unavailable share transfer is bounded and single-flight while local logging continues", t => {
  let callback;
  let calls = 0;
  let killed = false;
  const { log } = fixture(t, { sharedFolder: path.join(os.tmpdir(), "unused-fixture-share"),
    runCopy(executable, args, options, complete) {
      calls++;
      assert.equal(options.timeout, 10000);
      assert.equal(options.windowsHide, true);
      callback = complete;
      return { kill() { killed = true; } };
    } });
  log.sync();
  log.sync();
  assert.equal(calls, 1);
  log.record("download_attempt", { attempt: 1 });
  assert.equal(log.status().localState, "ready");
  callback(new Error("SECRET UNC ERROR"));
  assert.equal(log.status().sharedState, "unavailable");
  log.sync();
  assert.equal(calls, 2);
  callback(null);
  assert.equal(log.status().sharedState, "sent");
  log.sync();
  log.stop();
  assert.equal(killed, true);
  assert.doesNotMatch(fs.readFileSync(path.join(log.folder, "events.jsonl"), "utf8"), /SECRET/);
});

test("download logs explain real byte duplicates, missing copies and modified files without exposing names", async t => {
  const { root, log } = fixture(t);
  const store = new DownloadStore(path.join(root, "inbox.sqlite"));
  const messages = new Map();
  const groupId = "111@g.us";
  const otherId = "222@g.us";
  for (const id of [groupId, otherId]) store.saveGroup({ groupId: id, groupName: "PRIVATE", clientName: "PRIVATE",
    folderName: id.slice(0, 3) }, 100000);
  const source = { isReady: () => true, getMessage: async id => messages.get(id) };
  const downloader = new AttachmentDownloader({ store, source, configuration: {
    downloadFolder: path.join(root, "downloads"), timeZone: "UTC", maximumFileSizeMegabytes: 1,
    maximumDownloadAttempts: 1, retryDelaySeconds: 1, diagnostics: log,
  } });
  async function send(id, bytes, group = groupId) {
    const message = { id: { _serialized: id }, from: group, timestamp: 101, type: "document", hasMedia: true,
      downloadMedia: async () => ({ filename: "PRIVATE-invoice.pdf", mimetype: "application/pdf", data: Buffer.from(bytes).toString("base64") }) };
    messages.set(id, message);
    downloader.receive(message);
    while (downloader.running) await downloader.running;
    return store.getDownload(id);
  }
  try {
    const original = await send("private-1", "original");
    assert.equal((await send("private-2", "original")).status, "duplicate");
    assert.equal((await send("private-3", "original", otherId)).status, "saved");
    fs.unlinkSync(path.join(original.destinationPath, original.filePath));
    assert.equal((await send("private-4", "original")).status, "saved");
    await send("private-5", "different");
    const text = fs.readFileSync(path.join(log.folder, "events.jsonl"), "utf8");
    for (const event of ["duplicate_skipped", "duplicate_copy_missing", "same_name_different_bytes", "download_saved"])
      assert.ok(text.includes(event));
    assert.doesNotMatch(text, /PRIVATE|private-1|111@g.us|original/);
  } finally { await downloader.stop(); store.close(); }
});
