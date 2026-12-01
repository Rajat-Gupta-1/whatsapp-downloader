import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const currentSchemaVersion = 6;

export function migrateDatabase(database, databasePath, existed) {
  const version = database.prepare("PRAGMA user_version").get().user_version;
  if (version > currentSchemaVersion)
    throw new Error(
      `Database schema ${version} is newer than this application supports.`,
    );
  database.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  if (version === currentSchemaVersion) return null;

  if (existed) {
    const tables = database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => row.name);
    if (!tables.includes("groups") || !tables.includes("downloads"))
      throw new Error(
        "Unrecognized legacy database. No migration was applied.",
      );
  }

  let backupPath = null;
  if (existed) {
    backupPath = path.join(
      path.dirname(databasePath),
      `${path.basename(databasePath)}.before-v${currentSchemaVersion}-${Date.now()}-${randomUUID().slice(0, 8)}.sqlite`,
    );
    database.prepare("VACUUM INTO ?").run(backupPath);
    const snapshot = new DatabaseSync(backupPath, { readOnly: true });
    try {
      if (
        snapshot.prepare("PRAGMA integrity_check").get().integrity_check !==
        "ok"
      )
        throw new Error(
          "Pre-migration database backup did not pass its integrity check.",
        );
    } finally {
      snapshot.close();
    }
    if (!fs.existsSync(backupPath))
      throw new Error("Pre-migration database backup was not created.");
  }

  database.exec("BEGIN IMMEDIATE");
  try {
    if (version === 0) database.exec(`
      CREATE TABLE IF NOT EXISTS groups (
        groupId TEXT PRIMARY KEY, groupName TEXT NOT NULL, clientName TEXT NOT NULL,
        folderName TEXT NOT NULL UNIQUE COLLATE NOCASE, enabled INTEGER NOT NULL DEFAULT 1,
        enabledAt INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS downloads (
        messageId TEXT PRIMARY KEY, groupId TEXT NOT NULL REFERENCES groups(groupId),
        sentAt INTEGER NOT NULL, receivedAt INTEGER NOT NULL, originalName TEXT,
        status TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0,
        contentHash TEXT, filePath TEXT, bytes INTEGER, error TEXT, updatedAt INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS download_content ON downloads(groupId, contentHash, status);
      CREATE TABLE monitoring_periods (
        periodId INTEGER PRIMARY KEY, groupId TEXT NOT NULL REFERENCES groups(groupId),
        startedAt INTEGER NOT NULL, endedAt INTEGER,
        CHECK(endedAt IS NULL OR endedAt >= startedAt)
      );
      CREATE UNIQUE INDEX one_open_period ON monitoring_periods(groupId) WHERE endedAt IS NULL;
      CREATE INDEX periods_by_group ON monitoring_periods(groupId, startedAt);
      CREATE TABLE recovery_state (
        groupId TEXT PRIMARY KEY REFERENCES groups(groupId), status TEXT NOT NULL DEFAULT 'never',
        checkedThrough INTEGER, lastAttemptAt INTEGER, lastCheckedAt INTEGER, detail TEXT NOT NULL
      );
      INSERT INTO monitoring_periods(groupId, startedAt)
        SELECT groupId, CAST(enabledAt / 1000 AS INTEGER) FROM groups WHERE enabled = 1;
      INSERT INTO recovery_state(groupId, detail)
        SELECT groupId, 'Not checked. Legacy monitoring periods before the latest known enable time cannot be reconstructed.' FROM groups;
      PRAGMA user_version = 1;
    `);
    if (version < 2) database.exec(`
      ALTER TABLE groups ADD COLUMN destinationPath TEXT;
      ALTER TABLE downloads ADD COLUMN destinationPath TEXT;
      CREATE TABLE folder_assignments (
        folderKey TEXT PRIMARY KEY, folderPath TEXT NOT NULL,
        groupId TEXT NOT NULL REFERENCES groups(groupId)
      );
      CREATE TABLE history_imports (
        importId TEXT PRIMARY KEY, groupId TEXT NOT NULL REFERENCES groups(groupId),
        startDate TEXT NOT NULL, endDate TEXT NOT NULL, timeZone TEXT NOT NULL,
        since INTEGER NOT NULL, before INTEGER NOT NULL, messageLimit INTEGER NOT NULL,
        destinationPath TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'queued',
        detail TEXT NOT NULL, createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL,
        CHECK(before > since)
      );
      CREATE TABLE history_import_messages (
        importId TEXT NOT NULL REFERENCES history_imports(importId),
        messageId TEXT NOT NULL REFERENCES downloads(messageId),
        PRIMARY KEY(importId, messageId)
      );
      CREATE INDEX imports_by_status ON history_imports(status, createdAt);
      PRAGMA user_version = 2;
    `);
    if (version < 3) database.exec("ALTER TABLE groups ADD COLUMN linked INTEGER NOT NULL DEFAULT 1 CHECK(linked IN (0,1));");
    if (version < 4) database.exec("ALTER TABLE downloads ADD COLUMN relativeFolder TEXT; ALTER TABLE history_imports ADD COLUMN relativeFolder TEXT;");
    database.exec(`CREATE TABLE IF NOT EXISTS media_retry_schedule (
      messageId TEXT PRIMARY KEY REFERENCES downloads(messageId),
      cycles INTEGER NOT NULL DEFAULT 0 CHECK(cycles >= 0),
      nextAttemptAt INTEGER
    );
    CREATE INDEX IF NOT EXISTS media_retries_by_due ON media_retry_schedule(nextAttemptAt);
    `);
    database.exec(`CREATE TABLE IF NOT EXISTS blocked_senders (
      groupId TEXT NOT NULL REFERENCES groups(groupId),
      phoneNumber TEXT NOT NULL,
      PRIMARY KEY(groupId, phoneNumber)
    );
    PRAGMA user_version = 6; COMMIT;`);
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
  return backupPath;
}
