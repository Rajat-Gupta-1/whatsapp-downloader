import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// Store only selected-group media descriptors. The shared inbox owns all
// acceptance, deduplication and publication records.
export class AttachmentIndex {
  constructor(stateFolder, limit) {
    const location = path.join(stateFolder, "pilot-attachment-index.sqlite");
    if (fs.existsSync(location)) {
      const entry = fs.lstatSync(location);
      if (!entry.isFile() || entry.isSymbolicLink()) throw new Error("Invalid pilot attachment index.");
    }
    this.limit = limit;
    this.database = new DatabaseSync(location);
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS media (
        position INTEGER PRIMARY KEY,
        id TEXT UNIQUE NOT NULL,
        groupId TEXT NOT NULL,
        sentAt INTEGER NOT NULL,
        descriptor TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS media_group_date ON media(groupId, sentAt);
    `);
    this.insert = this.database.prepare("INSERT OR REPLACE INTO media(id, groupId, sentAt, descriptor) VALUES (?, ?, ?, ?)");
    this.trim = this.database.prepare("DELETE FROM media WHERE position <= (SELECT position FROM media ORDER BY position DESC LIMIT 1 OFFSET ?)");
    this.lookup = this.database.prepare("SELECT descriptor FROM media WHERE id = ?");
    this.range = this.database.prepare("SELECT descriptor FROM media WHERE groupId = ? AND sentAt >= ? ORDER BY sentAt DESC, position DESC LIMIT ?");
  }

  add(descriptor) {
    this.database.exec("BEGIN");
    try {
      this.insert.run(descriptor.id, descriptor.groupId, descriptor.timestamp, JSON.stringify(descriptor));
      this.trim.run(this.limit);
      this.database.exec("COMMIT");
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
  }

  find(id) {
    const row = this.lookup.get(id);
    return row ? JSON.parse(row.descriptor) : undefined;
  }

  history(groupId, since, limit) {
    return this.range.all(groupId, since, limit).map(row => JSON.parse(row.descriptor)).reverse();
  }

  clear() { this.database.exec("DELETE FROM media"); }
  close() { this.database.close(); }
}
