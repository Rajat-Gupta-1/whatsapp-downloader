import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DownloadStore } from "../src/storage/download-store.js";

function fixture(context) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-migration-"));
  context.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  return path.join(folder, "legacy.sqlite");
}

function createLegacy(databasePath) {
  const database = new DatabaseSync(databasePath);
  database.exec(`
    CREATE TABLE groups(groupId TEXT PRIMARY KEY, groupName TEXT NOT NULL, clientName TEXT NOT NULL,
      folderName TEXT NOT NULL UNIQUE COLLATE NOCASE, enabled INTEGER NOT NULL, enabledAt INTEGER NOT NULL);
    CREATE TABLE downloads(messageId TEXT PRIMARY KEY, groupId TEXT NOT NULL REFERENCES groups(groupId),
      sentAt INTEGER NOT NULL, receivedAt INTEGER NOT NULL, originalName TEXT, status TEXT NOT NULL DEFAULT 'pending',
      attempts INTEGER NOT NULL DEFAULT 0, contentHash TEXT, filePath TEXT, bytes INTEGER, error TEXT, updatedAt INTEGER NOT NULL);
    INSERT INTO groups VALUES ('111@g.us','First','First','First__111',1,100000);
    INSERT INTO groups VALUES ('222@g.us','Paused','Paused','Paused__222',0,50000);
    INSERT INTO downloads(messageId,groupId,sentAt,receivedAt,updatedAt) VALUES ('accepted','111@g.us',90,90000,90000);
  `);
  database.close();
}

test("legacy migration preserves records and produces a valid restorable pre-migration snapshot", (context) => {
  const databasePath = fixture(context);
  createLegacy(databasePath);
  const store = new DownloadStore(databasePath);
  const backupPath = store.migrationBackupPath;
  try {
    assert.equal(store.getDownload("accepted").status, "pending");
    assert.equal(store.getGroup("111@g.us").folderName, "First__111");
    assert.equal(store.isEligible("111@g.us", 99), false);
    assert.equal(store.isEligible("111@g.us", 100), true);
    assert.equal(store.earliestMonitoringTime("222@g.us"), null);
    assert.equal(
      store.database.prepare("PRAGMA user_version").get().user_version,
      6,
    );
    const backup = new DatabaseSync(backupPath, { readOnly: true });
    try {
      assert.equal(
        backup.prepare("PRAGMA integrity_check").get().integrity_check,
        "ok",
      );
      assert.equal(backup.prepare("PRAGMA user_version").get().user_version, 0);
      assert.equal(
        backup
          .prepare("SELECT folderName FROM groups WHERE groupId = ?")
          .get("111@g.us").folderName,
        "First__111",
      );
      assert.equal(
        backup.prepare("SELECT COUNT(*) AS count FROM downloads").get().count,
        1,
      );
    } finally {
      backup.close();
    }
    store.recordRecovery("111@g.us", {
      status: "checked",
      checkedThrough: 150,
    });
  } finally {
    store.close();
  }
  const reopened = new DownloadStore(databasePath);
  try {
    assert.equal(reopened.migrationBackupPath, null);
    assert.equal(reopened.getRecoveryState("111@g.us").checkedThrough, 150);
  } finally {
    reopened.close();
  }
  const restorePath = path.join(path.dirname(databasePath), "restored.sqlite");
  fs.copyFileSync(backupPath, restorePath);
  const restored = new DownloadStore(restorePath);
  try {
    assert.equal(restored.getDownload("accepted").sentAt, 90);
  } finally {
    restored.close();
  }
});

test("periods exclude intentional pauses and retain earlier enabled intervals across resume and rename", (context) => {
  const store = new DownloadStore(fixture(context));
  try {
    const group = {
      groupId: "111@g.us",
      groupName: "First",
      clientName: "First",
      folderName: "First__111",
      enabled: true,
    };
    store.saveGroup(group, 100000);
    store.saveGroup({ ...group, enabled: false }, 120000);
    store.saveGroup(group, 140000);
    store.saveGroup({ ...group, clientName: "Renamed" }, 150000);
    assert.equal(store.isEligible(group.groupId, 99), false);
    assert.equal(store.isEligible(group.groupId, 100), true);
    assert.equal(store.isEligible(group.groupId, 119), true);
    assert.equal(store.isEligible(group.groupId, 120), false);
    assert.equal(store.isEligible(group.groupId, 139), false);
    assert.equal(store.isEligible(group.groupId, 140), true);
    assert.equal(store.earliestMonitoringTime(group.groupId), 100);
    assert.equal(
      store.database
        .prepare("SELECT COUNT(*) AS count FROM monitoring_periods")
        .get().count,
      2,
    );
    assert.equal(store.getGroup(group.groupId).folderName, group.folderName);
  } finally {
    store.close();
  }
});

test("unsupported future schema and failed migrations leave the old data intact", (context) => {
  const databasePath = fixture(context);
  createLegacy(databasePath);
  const database = new DatabaseSync(databasePath);
  database.exec("CREATE TABLE monitoring_periods(bogus INTEGER)");
  database.close();
  assert.throws(() => new DownloadStore(databasePath), /already exists/);
  const inspect = new DatabaseSync(databasePath);
  try {
    assert.equal(inspect.prepare("PRAGMA user_version").get().user_version, 0);
    assert.equal(
      inspect.prepare("SELECT COUNT(*) AS count FROM downloads").get().count,
      1,
    );
    inspect.exec("PRAGMA user_version = 999");
  } finally {
    inspect.close();
  }
  assert.throws(() => new DownloadStore(databasePath), /newer/);
});

function addVersionOneState(databasePath) {
  const database = new DatabaseSync(databasePath);
  database.exec(`CREATE TABLE monitoring_periods(periodId INTEGER PRIMARY KEY,groupId TEXT,startedAt INTEGER,endedAt INTEGER);
    CREATE TABLE recovery_state(groupId TEXT PRIMARY KEY,status TEXT,checkedThrough INTEGER,lastAttemptAt INTEGER,lastCheckedAt INTEGER,detail TEXT);
    INSERT INTO monitoring_periods VALUES (1,'111@g.us',100,NULL);
    INSERT INTO recovery_state VALUES ('111@g.us','checked',150,NULL,NULL,'Fixture checkpoint');
    PRAGMA user_version=1;`);
  database.close();
}

test("version-1 upgrade snapshots existing records and adds folder/import metadata without inventing paths", context => {
  const file = fixture(context); createLegacy(file); addVersionOneState(file);
  const store = new DownloadStore(file);
  try {
    assert.equal(store.getDownload("accepted").destinationPath, null);
    assert.equal(store.getGroup("111@g.us").destinationPath, null);
    assert.equal(store.getRecoveryState("111@g.us").checkedThrough, 150);
    const backup = new DatabaseSync(store.migrationBackupPath, { readOnly: true });
    try {
      assert.equal(backup.prepare("PRAGMA user_version").get().user_version, 1);
      assert.equal(backup.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
      assert.equal(backup.prepare("SELECT COUNT(*) AS count FROM downloads").get().count, 1);
    } finally { backup.close(); }
  } finally { store.close(); }
});

test("a failed version-2 migration rolls back new columns and retains the version-1 checkpoint", context => {
  const file = fixture(context); createLegacy(file); addVersionOneState(file);
  const before = new DatabaseSync(file); before.exec("CREATE TABLE folder_assignments(bogus INTEGER)"); before.close();
  assert.throws(() => new DownloadStore(file), /already exists/);
  const after = new DatabaseSync(file);
  try {
    assert.equal(after.prepare("PRAGMA user_version").get().user_version, 1);
    assert.equal(after.prepare("PRAGMA table_info(groups)").all().some(item => item.name === "destinationPath"), false);
    assert.equal(after.prepare("SELECT checkedThrough FROM recovery_state").get().checkedThrough, 150);
  } finally { after.close(); }
});
