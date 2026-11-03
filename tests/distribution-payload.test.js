import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inspectPayload } from "../scripts/packaging/payload-manifest.js";

function payloadFixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-payload-"));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const name of ["src/main.js", "public/index.html", "runtime/node.exe", "runtime/LICENSE.txt",
    "node_modules/whatsapp-web.js/package.json", "config/default-settings.json"]) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), name.endsWith("default-settings.json")
      ? JSON.stringify({ downloadFolder: "downloads", browserExecutable: "" }) : "fixture");
  }
  return root;
}

test("distribution audit hashes an allowlisted payload and rejects private data or developer extras", (context) => {
  const root = payloadFixture(context);
  assert.equal(inspectPayload(root).length, 6);
  fs.mkdirSync(path.join(root, ".local"));
  assert.throws(() => inspectPayload(root), /Unexpected distribution/);
  fs.rmdirSync(path.join(root, ".local"));
  fs.writeFileSync(path.join(root, "src/operator.sqlite"), "fixture");
  assert.throws(() => inspectPayload(root), /Private operational/);
});

test("distribution audit rejects portable links and machine-specific defaults", (context) => {
  const root = payloadFixture(context);
  fs.symlinkSync(path.join(root, "public"), path.join(root, "src/linked"), "junction");
  assert.throws(() => inspectPayload(root), /must not contain links/);
  fs.unlinkSync(path.join(root, "src/linked"));
  fs.writeFileSync(path.join(root, "config/default-settings.json"),
    JSON.stringify({ downloadFolder: "D:/Private Client Files", browserExecutable: "" }));
  assert.throws(() => inspectPayload(root), /machine-specific/);
});

test("vendor protocol session source is permitted but browser profile artifacts are rejected", (context) => {
  const root = payloadFixture(context);
  const vendorFolder = path.join(root, "node_modules/protocol/session");
  fs.mkdirSync(vendorFolder, { recursive: true });
  fs.writeFileSync(path.join(vendorFolder, "commands.js"), "// protocol fixture");
  assert.equal(inspectPayload(root).length, 7);
  fs.writeFileSync(path.join(vendorFolder, "Cookies"), "fixture");
  assert.throws(() => inspectPayload(root), /Private operational/);
});

test("only clean defaults and expected program assets are distributed", (context) => {
  const root = payloadFixture(context);
  fs.writeFileSync(path.join(root, "config/operator-settings.json"), "fixture");
  assert.throws(() => inspectPayload(root), /Unexpected program\/configuration/);
});
