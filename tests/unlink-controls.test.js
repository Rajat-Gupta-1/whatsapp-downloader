import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DownloadStore } from "../src/storage/download-store.js";
import { WhatsAppConnection } from "../src/whatsapp/whatsapp-connection.js";

function fixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-unlink-"));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test("group unlink retains folders/records/pending work, closes periods and persists across restart", context => {
  const root = fixture(context);
  const file = path.join(root, "state.sqlite");
  let store = new DownloadStore(file);
  const folder = path.join(root, "client"); fs.mkdirSync(folder);
  const group = { groupId: "123456789@g.us", groupName: "Fixture", clientName: "Client", folderName: "client", destinationPath: folder };
  store.saveGroup(group, 100000);
  store.addMessage({ messageId: "pending", groupId: group.groupId, sentAt: 101, destinationPath: folder });
  const job = store.createHistoryImport({ groupId: group.groupId, startDate: "1970-01-01", endDate: "1970-01-01", timeZone: "UTC", since: 0, before: 100, messageLimit: 100, destinationPath: folder });
  store.saveGroup({ ...group, linked: false, enabled: false }, 200000);
  assert.equal(store.listGroups().length, 0);
  assert.equal(store.listGroups({ includeUnlinked: true }).length, 1);
  assert.equal(store.nextPendingDownload(), undefined);
  assert.equal(store.getDownload("pending").status, "pending");
  assert.equal(store.getHistoryImport(job.importId).status, "cancelled");
  assert.equal(store.isEligible(group.groupId, 201), false);
  assert.equal(store.folderAssignments()[0].groupId, group.groupId);
  store.close(); store = new DownloadStore(file);
  try {
    assert.equal(store.listGroups().length, 0);
    store.saveGroup(group, 300000);
    assert.equal(store.listGroups().length, 1);
    assert.equal(store.nextPendingDownload().messageId, "pending");
    assert.equal(store.isEligible(group.groupId, 250), false);
    assert.equal(store.isEligible(group.groupId, 301), true);
  } finally { store.close(); }
});

test("schema-2 upgrade produces a verified backup before adding durable link state", context => {
  const root = fixture(context); const file = path.join(root, "state.sqlite");
  const initial = new DownloadStore(file); initial.close();
  const old = new DatabaseSync(file);
  old.exec("ALTER TABLE groups DROP COLUMN linked; ALTER TABLE downloads DROP COLUMN relativeFolder; ALTER TABLE history_imports DROP COLUMN relativeFolder; PRAGMA user_version=2"); old.close();
  const upgraded = new DownloadStore(file);
  try {
    assert.equal(upgraded.database.prepare("PRAGMA user_version").get().user_version, 6);
    const backup = new DatabaseSync(upgraded.migrationBackupPath, { readOnly: true });
    try {
      assert.equal(backup.prepare("PRAGMA user_version").get().user_version, 2);
      assert.equal(backup.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
      assert.equal(backup.prepare("PRAGMA table_info(groups)").all().some(row => row.name === "linked"), false);
    } finally { backup.close(); }
  } finally { upgraded.close(); }
});

test("account unlink logs out remotely before scoped profile removal and permits manual reconnect", async context => {
  const root = fixture(context); const profile = path.join(root, "session", "session"); fs.mkdirSync(profile, { recursive: true });
  const source = new WhatsAppConnection({ stateFolder: root });
  const calls = [];
  source.client = { pupPage: { evaluate: async () => { calls.push("remote logout"); } },
    pupBrowser: { close: async () => calls.push("browser close") }, destroy: async () => calls.push("destroy"),
    authStrategy: { userDataDir: profile, logout: async () => calls.push("scoped cleanup") } };
  source.setStatus("ready", "fixture");
  await source.unlink();
  assert.deepEqual(calls, ["remote logout", "browser close", "destroy", "scoped cleanup"]);
  assert.equal(source.status.state, "disconnected"); assert.equal(source.client, null);
  assert.equal(source.closed, false); assert.equal(source.unlinking, false);
  let attempts = 0; source.initializeClient = async () => { attempts++; };
  await source.connect(); assert.equal(attempts, 1); await source.stop();
});

test("account unlink rejects offline and unexpected profiles, and retains local auth when remote logout fails", async context => {
  const root = fixture(context); const profile = path.join(root, "session", "session"); fs.mkdirSync(profile, { recursive: true });
  const source = new WhatsAppConnection({ stateFolder: root });
  await assert.rejects(source.unlink(), /Connect WhatsApp/);
  let removed = false;
  source.client = { authStrategy: { userDataDir: root, logout: async () => { removed = true; } } };
  source.setStatus("ready", "fixture");
  await assert.rejects(source.unlink(), /location/); assert.equal(removed, false);
  source.client.authStrategy.userDataDir = profile;
  source.client.pupPage = { evaluate: async () => { throw Error("offline"); } };
  await assert.rejects(source.unlink(), /Could not finish/);
  assert.equal(removed, false); assert.equal(fs.existsSync(profile), true);
  assert.equal(source.status.state, "error"); assert.equal(source.unlinking, false);
});
