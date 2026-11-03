import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { prepareFolderPicker } from "../src/server/folder-chooser.js";
import { userDownloadsFolder } from "../src/server/default-client-folders.js";

test("folder helper prepares once and verifies native COM options without opening a dialog", { skip: process.platform !== "win32" }, async context => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-native-picker-"));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const outputExecutable = path.join(root, "folder-picker.exe");
  const first = prepareFolderPicker({}, { outputExecutable });
  const second = prepareFolderPicker({}, { outputExecutable });
  assert.equal(first, second);
  const file = await first;
  const before = fs.statSync(file).mtimeMs;
  assert.equal(await prepareFolderPicker({}, { outputExecutable }), file);
  assert.equal(fs.statSync(file).mtimeMs, before);
  const { stdout } = await promisify(execFile)(file, ["--verify"], { windowsHide: true, timeout: 10000 });
  assert.equal(stdout.trim(), "ready");
  assert.deepEqual(fs.readdirSync(root), ["folder-picker.exe"]);
});

test("Downloads default resolves redirected folders and falls back without changing the registry", () => {
  const root = path.resolve(os.tmpdir(), "fixture-user");
  const expected = path.join(root, "Redirected Downloads");
  const resolved = userDownloadsFolder({ environment: { USERPROFILE: root }, home: root,
    execute: () => "value REG_EXPAND_SZ %USERPROFILE%" + path.sep + "Redirected Downloads\r\n" });
  assert.equal(resolved, expected);
  assert.equal(userDownloadsFolder({ environment: { USERPROFILE: root }, home: root,
    execute: () => { throw Error("Not readable"); } }), path.join(root, "Downloads"));
});
