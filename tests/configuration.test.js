import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readConfiguration } from "../src/configuration.js";

test("old configuration receives recovery defaults and explicit invalid bounds are rejected", (context) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-config-"));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const settings = {
    port: 3210,
    downloadFolder: "downloads",
    timeZone: "Asia/Kolkata",
    browserExecutable: "",
    maximumDownloadAttempts: 3,
    retryDelaySeconds: 5,
    maximumFileSizeMegabytes: 200,
  };
  const write = (extra) =>
    fs.writeFileSync(
      path.join(root, "config.json"),
      JSON.stringify({ ...settings, ...extra }),
    );
  write({});
  const configuration = readConfiguration({ root });
  assert.equal(configuration.recoveryIntervalSeconds, 300);
  assert.equal(configuration.maximumRecoveryMessages, 2000);
  assert.equal(configuration.maximumAutomaticRetryCycles, 8);
  assert.equal(configuration.automaticRetryDelayMinutes, 5);
  const demo = readConfiguration({ root, demo: true });
  assert.notEqual(configuration.stateFolder, demo.stateFolder);
  assert.notEqual(configuration.downloadFolder, demo.downloadFolder);
  assert.equal(demo.port, 3211);
  write({ suggestClientFolders: "false" });
  assert.throws(() => readConfiguration({ root }), /must be true or false/);
  for (const invalid of [
    { maximumRecoveryMessages: Infinity },
    { maximumRecoveryMessages: 0 },
    { recoveryIntervalSeconds: 1 },
    { maximumAutomaticRetryCycles: -1 },
    { maximumAutomaticRetryCycles: 21 },
    { automaticRetryDelayMinutes: 0 },
  ]) {
    write(invalid);
    assert.throws(() => readConfiguration({ root }), /must be an integer/);
  }
});
