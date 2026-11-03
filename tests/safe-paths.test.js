import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  safeFileName,
  groupFolderName,
  containedPath,
  monthForTimestamp,
  ensureSafeDirectory,
} from "../src/storage/safe-paths.js";

test("unsafe and reserved Windows filenames become ordinary leaf filenames", () => {
  assert.equal(safeFileName("../../CON.pdf"), "_CON.pdf");
  assert.equal(
    safeFileName("..\\client\\invoice:2026?.pdf"),
    "invoice_2026_.pdf",
  );
  assert.equal(safeFileName(".."), "attachment");
  assert.ok(safeFileName("x".repeat(300) + ".xlsx").endsWith(".xlsx"));
  assert.ok(safeFileName("x".repeat(300) + ".xlsx").length <= 100);
});

test("same names have different folders and invalid group IDs are rejected", () => {
  assert.notEqual(
    groupFolderName("Client", "111@g.us"),
    groupFolderName("Client", "222@g.us"),
  );
  assert.throws(() => groupFolderName("Client", "../../client"), /group ID/);
  assert.throws(() => containedPath("/downloads", "../other"), /inside/);
});

test("month folders use the configured timezone", () => {
  assert.equal(
    monthForTimestamp(
      Date.parse("2026-10-31T20:00:00Z") / 1000,
      "Asia/Kolkata",
    ),
    "2026-11",
  );
});

test("junctions inside a client folder cannot redirect downloads to another client", (context) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-paths-"));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "first"));
  fs.mkdirSync(path.join(root, "second"));
  fs.symlinkSync(
    path.join(root, "second"),
    path.join(root, "first", "redirect"),
    process.platform === "win32" ? "junction" : "dir",
  );
  assert.throws(
    () => ensureSafeDirectory(root, "first", "redirect"),
    /Unsafe destination/,
  );
});
