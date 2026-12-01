import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DownloadStore } from "../src/storage/download-store.js";

function versionThreeFixture(context, conflict = false) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-layout-migration-"));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, "test.sqlite");
  const store = new DownloadStore(file);
  store.saveGroup({ groupId: "123@g.us", groupName: "Fixture", clientName: "Client", folderName: "client" });
  store.addMessage({ messageId: "already-accepted", groupId: "123@g.us", sentAt: 100 });
  store.close();
  const old = new DatabaseSync(file);
  if (!conflict) old.exec("ALTER TABLE downloads DROP COLUMN relativeFolder");
  old.exec("ALTER TABLE history_imports DROP COLUMN relativeFolder; PRAGMA user_version=3");
  old.close();
  return file;
}

test("schema-3 layout upgrade snapshots accepted rows and preserves legacy layout as null", context => {
  const file = versionThreeFixture(context);
  const store = new DownloadStore(file);
  try {
    assert.equal(store.database.prepare("PRAGMA user_version").get().user_version, 6);
    assert.equal(store.getDownload("already-accepted").relativeFolder, null);
    assert.equal(store.getDownload("already-accepted").status, "pending");
    const backup = new DatabaseSync(store.migrationBackupPath, { readOnly: true });
    try {
      assert.equal(backup.prepare("PRAGMA user_version").get().user_version, 3);
      assert.equal(backup.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
      assert.equal(backup.prepare("SELECT COUNT(*) AS count FROM downloads").get().count, 1);
    } finally { backup.close(); }
  } finally { store.close(); }
});

test("failed layout migration keeps schema-3 records and rolls back new metadata", context => {
  const file = versionThreeFixture(context, true);
  assert.throws(() => new DownloadStore(file), /duplicate column/);
  const remaining = new DatabaseSync(file, { readOnly: true });
  try {
    assert.equal(remaining.prepare("PRAGMA user_version").get().user_version, 3);
    assert.equal(remaining.prepare("SELECT status FROM downloads").get().status, "pending");
    assert.equal(remaining.prepare("PRAGMA table_info(history_imports)").all().some(row => row.name === "relativeFolder"), false);
  } finally { remaining.close(); }
});
