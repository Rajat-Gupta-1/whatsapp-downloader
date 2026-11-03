import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

test("native browser recovery policy accepts only an exact private root profile and rejects ordinary/child/different profiles", { skip: process.platform !== "win32" }, async context => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-browser-policy-"));
  context.after(() => {
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith("inbox-browser-policy-"));
    fs.rmSync(root, { recursive: true, force: true });
  });
  const run = promisify(execFile);
  const helper = path.join(root, "AppBrowserRecovery.exe");
  await run(path.join(process.env.SystemRoot, "Microsoft.NET/Framework64/v4.0.30319/csc.exe"),
    ["/nologo", "/target:exe", "/reference:System.Management.dll", "/out:" + helper, path.resolve("installer/AppBrowserRecovery.cs")], { windowsHide: true });
  const policy = await run(helper, ["--verify"], { windowsHide: true });
  assert.equal(policy.stdout.trim(), "ready");
  await context.test("a newer reused parent PID cannot own an older browser; a real earlier parent stays protected", async () => {
    const parentPolicy = await run(helper, ["--verify-parent-policy"], { windowsHide: true });
    assert.equal(parentPolicy.stdout.trim(), "ready");
  });
  await assert.rejects(() => run(helper, [Buffer.from(path.join(root, "OrdinaryChromeProfile")).toString("base64")], { windowsHide: true }), error => error.code === 2);
  const unusedProfile = path.join(root, ".local/session/session");
  const noProcesses = await run(helper, [Buffer.from(unusedProfile).toString("base64")], { windowsHide: true });
  assert.deepEqual(JSON.parse(noProcesses.stdout), { closed: 0, active: 0 });
});
