import test from "node:test";
import assert from "node:assert/strict";
import { migrateDatabase } from "../src/storage/database-migrations.js";

test("backup creation failure aborts migration before schema mutation", () => {
  const operations = [];
  const database = {
    prepare(sql) {
      if (sql === "PRAGMA user_version")
        return { get: () => ({ user_version: 0 }) };
      if (sql.includes("sqlite_master"))
        return { all: () => [{ name: "groups" }, { name: "downloads" }] };
      if (sql === "VACUUM INTO ?")
        return {
          run() {
            throw new Error("simulated full backup volume");
          },
        };
      throw new Error(`Unexpected statement ${sql}`);
    },
    exec(sql) {
      operations.push(sql);
    },
  };
  assert.throws(
    () => migrateDatabase(database, "fixture.sqlite", true),
    /full backup volume/,
  );
  assert.ok(
    operations.every(
      (sql) => !sql.includes("BEGIN") && !sql.includes("CREATE TABLE"),
    ),
  );
});
