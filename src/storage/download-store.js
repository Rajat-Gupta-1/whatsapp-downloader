import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { migrateDatabase } from "./database-migrations.js";
import { folderKey, foldersOverlap } from "./group-folders.js";
import { normalizeBlockedNumbers } from "../whatsapp/sender-identity.js";

const recoveryFields = new Set([
  "status", "checkedThrough", "lastAttemptAt", "lastCheckedAt", "detail",
]);
const downloadFields = new Set([
  "status", "attempts", "contentHash", "filePath", "bytes", "error",
  "originalName", "destinationPath",
]);

export class DownloadStore {
  constructor(databasePath) {
    const existed =
      fs.existsSync(databasePath) && fs.statSync(databasePath).size > 0;
    this.database = new DatabaseSync(databasePath);
    try {
      this.migrationBackupPath = migrateDatabase(
        this.database,
        databasePath,
        existed,
      );
    } catch (error) {
      this.database.close();
      throw error;
    }
  }

  listGroups({ includeUnlinked = false } = {}) {
    return this.database
      .prepare(`SELECT * FROM groups ${includeUnlinked ? "" : "WHERE linked = 1"} ORDER BY clientName`)
      .all();
  }
  getGroup(groupId) {
    return this.database
      .prepare("SELECT * FROM groups WHERE groupId = ?")
      .get(groupId);
  }

  blockedSenderNumbers(groupId) {
    return this.database.prepare("SELECT phoneNumber FROM blocked_senders WHERE groupId = ? ORDER BY phoneNumber")
      .all(groupId).map(row => row.phoneNumber);
  }

  setBlockedSenderNumbers(groupId, numbers) {
    const normalized = normalizeBlockedNumbers(numbers);
    if (!this.getGroup(groupId)?.linked) throw new Error("Select a linked client group.");
    this.database.exec("BEGIN IMMEDIATE");
    try {
      this.database.prepare("DELETE FROM blocked_senders WHERE groupId = ?").run(groupId);
      const insert = this.database.prepare("INSERT INTO blocked_senders(groupId, phoneNumber) VALUES (?, ?)");
      for (const number of normalized) insert.run(groupId, number);
      this.database.exec("COMMIT");
    } catch (error) { this.database.exec("ROLLBACK"); throw error; }
    return normalized;
  }

  saveGroup(
    { groupId, groupName, clientName, folderName, enabled = true,
      destinationPath, legacyDestinationPath, linked = true },
    now = Date.now(),
  ) {
    enabled = linked ? enabled : false;
    const existing = this.getGroup(groupId);
    // folderName remains a stable legacy identifier; physical destinations are versioned separately.
    this.database.exec("BEGIN IMMEDIATE");
    try {
      this.database
        .prepare(
          `INSERT INTO groups (groupId, groupName, clientName, folderName, enabled, enabledAt)
      VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(groupId) DO UPDATE SET
      groupName = excluded.groupName, clientName = excluded.clientName, enabled = excluded.enabled,
      enabledAt = CASE WHEN groups.enabled = 0 AND excluded.enabled = 1 THEN excluded.enabledAt ELSE groups.enabledAt END`,
        )
        .run(
          groupId,
          groupName,
          clientName,
          existing?.folderName ?? folderName,
          enabled ? 1 : 0,
          now,
        );
      const second = Math.floor(now / 1000);
      if (enabled && (!existing || !existing.enabled)) {
        this.database
          .prepare(
            "INSERT INTO monitoring_periods(groupId, startedAt) VALUES (?, ?)",
          )
          .run(groupId, second);
      } else if (!enabled && existing?.enabled) {
        this.database
          .prepare(
            "UPDATE monitoring_periods SET endedAt = MAX(startedAt, ?) WHERE groupId = ? AND endedAt IS NULL",
          )
          .run(second, groupId);
      }
      this.database
        .prepare(
          "INSERT OR IGNORE INTO recovery_state(groupId, detail) VALUES (?, 'Not checked yet.')",
        )
        .run(groupId);
      if (destinationPath !== undefined && destinationPath !== null) {
        const oldPath = existing?.destinationPath || legacyDestinationPath;
        const assignments = oldPath ? [oldPath, destinationPath] : [destinationPath];
        for (const folderPath of assignments) {
          if (this.folderAssignments().some((entry) => entry.groupId !== groupId &&
            foldersOverlap(folderPath, entry.folderPath)))
            throw new Error("This folder is already owned by another group.");
          this.database.prepare(`INSERT OR IGNORE INTO folder_assignments(folderKey, folderPath, groupId)
            VALUES (?, ?, ?)`).run(folderKey(folderPath), folderPath, groupId);
        }
        if (oldPath) this.database.prepare(`UPDATE downloads SET destinationPath = ?
          WHERE groupId = ? AND destinationPath IS NULL`).run(oldPath, groupId);
        this.database.prepare("UPDATE groups SET destinationPath = ? WHERE groupId = ?")
          .run(destinationPath, groupId);
      }
      this.database.prepare("UPDATE groups SET linked = ? WHERE groupId = ?").run(linked ? 1 : 0, groupId);
      if (!linked) this.database.prepare("UPDATE history_imports SET status = 'cancelled', detail = 'Group link removed. Accepted files retained.', updatedAt = ? WHERE groupId = ? AND status IN ('queued','scanning')").run(now, groupId);
      this.database.exec("COMMIT");
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
    return this.getGroup(groupId);
  }

  folderAssignments() {
    return this.database.prepare("SELECT * FROM folder_assignments").all();
  }

  isEligible(groupId, sentAt) {
    return Boolean(
      this.database
        .prepare(
          `SELECT 1 FROM monitoring_periods WHERE groupId = ? AND startedAt <= ?
      AND (endedAt IS NULL OR endedAt > ?) LIMIT 1`,
        )
        .get(groupId, sentAt, sentAt),
    );
  }

  earliestMonitoringTime(groupId) {
    return (
      this.database
        .prepare(
          "SELECT MIN(startedAt) AS startedAt FROM monitoring_periods WHERE groupId = ?",
        )
        .get(groupId)?.startedAt ?? null
    );
  }

  recoveryStates() {
    return this.database
      .prepare("SELECT * FROM recovery_state ORDER BY groupId")
      .all();
  }
  getRecoveryState(groupId) {
    return this.database
      .prepare("SELECT * FROM recovery_state WHERE groupId = ?")
      .get(groupId);
  }
  recordRecovery(groupId, changes) {
    const fields = Object.keys(changes);
    if (
      !fields.length ||
      fields.some((key) => !recoveryFields.has(key))
    )
      throw new Error("Invalid recovery field.");
    this.database
      .prepare(
        `UPDATE recovery_state SET ${fields
          .map((key) => `${key} = ?`)
          .join(", ")} WHERE groupId = ?`,
      )
      .run(...Object.values(changes), groupId);
    this.diagnostics?.record("recovery_result", { group: this.diagnostics.reference(groupId), status: changes.status });
  }

  addMessage({ messageId, groupId, sentAt, destinationPath = null, relativeFolder = null }, now = Date.now()) {
    return (
      this.database
        .prepare(
          `INSERT OR IGNORE INTO downloads
      (messageId, groupId, sentAt, receivedAt, updatedAt, destinationPath, relativeFolder) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(messageId, groupId, sentAt, now, now, destinationPath, relativeFolder).changes > 0
    );
  }

  getDownload(messageId) {
    return this.database
      .prepare("SELECT * FROM downloads WHERE messageId = ?")
      .get(messageId);
  }
  contentMatches(groupId, hash) {
    // Match bytes only within the originating client's group.
    return this.database
      .prepare(
        "SELECT * FROM downloads WHERE groupId = ? AND contentHash = ? AND status = 'saved'",
      )
      .all(groupId, hash);
  }

  hasDifferentContentWithName(groupId, name, hash) {
    return Boolean(this.database.prepare("SELECT 1 FROM downloads WHERE groupId = ? AND originalName = ? AND contentHash <> ? AND status = 'saved' LIMIT 1")
      .get(groupId, name, hash));
  }

  nextPendingDownload() {
    return this.database
      .prepare(
        `SELECT downloads.* FROM downloads JOIN groups USING(groupId)
        LEFT JOIN media_retry_schedule USING(messageId)
        WHERE downloads.status = 'pending' AND groups.enabled = 1
        ORDER BY CASE WHEN media_retry_schedule.cycles > 0 THEN 1 ELSE 0 END, receivedAt LIMIT 1`,
      )
      .get();
  }

  updateDownload(messageId, changes) {
    if (Object.keys(changes).some((key) => !downloadFields.has(key)))
      throw new Error("Invalid download field.");
    const fields = { ...changes, updatedAt: Date.now() };
    this.database
      .prepare(
        `UPDATE downloads SET ${Object.keys(fields)
          .map((key) => `${key} = ?`)
          .join(", ")} WHERE messageId = ?`,
      )
      .run(...Object.values(fields), messageId);
  }

  retryFailed(messageId) {
    const entry = this.getDownload(messageId);
    if (!entry || entry.status !== "failed")
      throw new Error("Only failed downloads can be retried.");
    if (!this.getGroup(entry.groupId)?.enabled)
      throw new Error("Enable this group before retrying.");
    this.database.exec("BEGIN IMMEDIATE");
    try {
      this.updateDownload(messageId, { status: "pending", attempts: 0, error: null });
      this.database.prepare("DELETE FROM media_retry_schedule WHERE messageId = ?").run(messageId);
      this.database.exec("COMMIT");
    } catch (error) { this.database.exec("ROLLBACK"); throw error; }
  }

  finishFailedDownload(messageId, retryOptions = null) {
    // Failure outcome and its deferred retry are one durable decision.
    this.database.exec("BEGIN IMMEDIATE");
    try {
      this.updateDownload(messageId, { status: "failed" });
      if (retryOptions) this.scheduleMediaRetry(messageId, retryOptions);
      else this.cancelMediaRetry(messageId);
      this.database.exec("COMMIT");
    } catch (error) { this.database.exec("ROLLBACK"); throw error; }
  }

  scheduleMediaRetry(messageId, { now, delayMinutes, maximumCycles }) {
    const previous = this.database.prepare("SELECT cycles FROM media_retry_schedule WHERE messageId = ?").get(messageId);
    const cycles = previous?.cycles ?? 0;
    const nextAttemptAt = cycles < maximumCycles
      ? now + Math.min(delayMinutes * 2 ** cycles, 360) * 60000 : null;
    this.database.prepare(`INSERT INTO media_retry_schedule(messageId, cycles, nextAttemptAt) VALUES (?, ?, ?)
      ON CONFLICT(messageId) DO UPDATE SET nextAttemptAt = excluded.nextAttemptAt`).run(messageId, cycles, nextAttemptAt);
  }

  cancelMediaRetry(messageId) {
    this.database.prepare("UPDATE media_retry_schedule SET nextAttemptAt = NULL WHERE messageId = ?").run(messageId);
  }

  queueDueMediaRetries(now = Date.now(), limit = 25, maximumCycles = 8) {
    const due = this.database.prepare(`SELECT downloads.messageId FROM media_retry_schedule
      JOIN downloads USING(messageId) JOIN groups USING(groupId)
      WHERE nextAttemptAt <= ? AND cycles < ? AND downloads.status = 'failed' AND groups.enabled = 1 AND groups.linked = 1
      ORDER BY nextAttemptAt, downloads.messageId LIMIT ?`).all(now, maximumCycles, limit);
    if (!due.length) return 0;
    this.database.exec("BEGIN IMMEDIATE");
    try {
      for (const { messageId } of due) {
        this.updateDownload(messageId, { status: "pending", attempts: 0, error: null });
        this.database.prepare("UPDATE media_retry_schedule SET cycles = cycles + 1, nextAttemptAt = NULL WHERE messageId = ?").run(messageId);
      }
      this.database.exec("COMMIT");
    } catch (error) { this.database.exec("ROLLBACK"); throw error; }
    return due.length;
  }

  recentDownloads(limit = 100, status = null) {
    if (status && !["pending", "saved", "duplicate", "failed"].includes(status))
      throw new Error("Choose a valid download status.");
    return this.database
      .prepare(
        `SELECT downloads.*, groups.clientName, COALESCE(media_retry_schedule.cycles, 0) AS automaticRetryCycles,
        media_retry_schedule.nextAttemptAt AS nextAutomaticRetryAt FROM downloads
      JOIN groups USING(groupId) LEFT JOIN media_retry_schedule USING(messageId)
      ${status ? "WHERE downloads.status = ?" : ""}
      ORDER BY receivedAt DESC, messageId LIMIT ?`,
      )
      .all(...(status ? [status, limit] : [limit]));
  }

  summary() {
    const counts = {
      saved: 0,
      duplicate: 0,
      failed: 0,
      pending: 0,
      skipped: 0,
    };
    for (const row of this.database
      .prepare(
        "SELECT status, COUNT(*) AS count FROM downloads GROUP BY status",
      )
      .all()) {
      counts[row.status] = row.count;
    }
    return counts;
  }

  createHistoryImport({ groupId, startDate, endDate, timeZone, since, before,
    messageLimit, destinationPath, relativeFolder = null }, now = Date.now()) {
    const existing = this.database.prepare(`SELECT * FROM history_imports
      WHERE groupId = ? AND since = ? AND before = ? AND status IN ('queued','scanning')`)
      .get(groupId, since, before);
    if (existing) return existing;
    const importId = randomUUID();
    this.database.prepare(`INSERT INTO history_imports
      (importId,groupId,startDate,endDate,timeZone,since,before,messageLimit,destinationPath,relativeFolder,detail,createdAt,updatedAt)
      VALUES (?,?,?,?,?,?,?,?,?,?,'Explicit date-range import queued.',?,?)`)
      .run(importId,groupId,startDate,endDate,timeZone,since,before,messageLimit,destinationPath,relativeFolder,now,now);
    return this.getHistoryImport(importId);
  }

  getHistoryImport(importId) {
    return this.database.prepare("SELECT * FROM history_imports WHERE importId = ?").get(importId);
  }

  nextHistoryImport() {
    return this.database.prepare(`SELECT history_imports.* FROM history_imports JOIN groups USING(groupId)
      WHERE history_imports.status = 'queued' AND groups.enabled = 1 ORDER BY createdAt, importId LIMIT 1`).get();
  }

  updateHistoryImport(importId, status, detail, messageLimit) {
    if (!["queued","scanning","checked","incomplete","failed","cancelled"].includes(status))
      throw new Error("Invalid import status.");
    this.database.prepare(`UPDATE history_imports SET status=?,detail=?,updatedAt=?,
      messageLimit=COALESCE(?,messageLimit) WHERE importId=?`)
      .run(status, detail, Date.now(), messageLimit ?? null, importId);
    const job = this.diagnostics ? this.getHistoryImport(importId) : null;
    if (job) this.diagnostics.record("history_result", { group: this.diagnostics.reference(job.groupId), status });
  }

  resetInterruptedImports() {
    this.database.prepare(`UPDATE history_imports SET status='queued',
      detail='Interrupted scan queued again; already accepted files are retained.' WHERE status='scanning'`).run();
  }

  importAllowsMessage(importId, groupId, timestamp) {
    const job = this.getHistoryImport(importId);
    return Boolean(job && job.groupId === groupId && job.status === "scanning" &&
      Number.isFinite(timestamp) && timestamp >= job.since && timestamp < job.before);
  }

  linkImportedMessage(importId, messageId) {
    const job = this.getHistoryImport(importId);
    const message = this.getDownload(messageId);
    if (!job || !message || job.groupId !== message.groupId ||
      message.sentAt < job.since || message.sentAt >= job.before)
      throw new Error("Imported message does not match its approved range/group.");
    this.database.prepare("INSERT OR IGNORE INTO history_import_messages VALUES (?, ?)").run(importId, messageId);
  }

  historyImports(limit = 20) {
    return this.database.prepare(`SELECT history_imports.*, groups.clientName,
      COUNT(downloads.messageId) AS matched,
      SUM(CASE WHEN downloads.status='saved' THEN 1 ELSE 0 END) AS saved,
      SUM(CASE WHEN downloads.status='duplicate' THEN 1 ELSE 0 END) AS duplicate,
      SUM(CASE WHEN downloads.status='pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN downloads.status='failed' THEN 1 ELSE 0 END) AS failed
      FROM history_imports JOIN groups USING(groupId)
      LEFT JOIN history_import_messages USING(importId)
      LEFT JOIN downloads ON downloads.messageId=history_import_messages.messageId
      GROUP BY history_imports.importId ORDER BY history_imports.createdAt DESC LIMIT ?`).all(limit);
  }

  close() {
    this.database.close();
  }
}
