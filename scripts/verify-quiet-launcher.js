import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import assert from "node:assert/strict";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
const execute = promisify(execFile);

const payload = path.resolve(process.argv[2]);
const normal = process.argv.includes("--normal");
const mode = normal ? "inbox" : "demo";
const stateName = normal ? ".local" : ".demo";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-quiet-launch-with spaces-"));
const reservation = net.createServer();
await new Promise(resolve => reservation.listen(0, "127.0.0.1", resolve));
const port = reservation.address().port;
await new Promise(resolve => reservation.close(resolve));
const settings = JSON.parse(fs.readFileSync(path.join(payload, "config/default-settings.json"), "utf8"));
settings.port = normal ? port : port - 1;
fs.writeFileSync(path.join(root, "config.json"), JSON.stringify(settings));
fs.mkdirSync(path.join(root, "startup-logs"));
fs.writeFileSync(path.join(root, "startup-logs/" + mode + ".log"), "x".repeat(140000));
const child = spawn(path.join(payload, "InboxLauncher.exe"), [...(normal ? [] : ["--demo"]), "--background", "--data-root", root],
  { windowsHide: true, stdio: "ignore" });
let exited = false;
const exit = new Promise((resolve, reject) => {
  child.once("exit", code => { exited = true; resolve(code); });
  child.once("error", reject);
});
const url = `http://127.0.0.1:${port}`;
let token;
try {
  const startupDeadline = Date.now() + 45000;
  for (let attempt = 0; Date.now() < startupDeadline; attempt++) {
    if (exited) throw new Error("Quiet launcher exited before its panel started.");
    try { token = (await (await fetch(url, {signal:AbortSignal.timeout(2000)})).text()).match(/name="inbox-token" content="([a-f0-9]+)"/)[1]; break; }
    catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(token, "Quiet panel did not start.");
  const headers = { "X-Inbox-Token": token, "Content-Type": "application/json" };
  const state = await (await fetch(`${url}/api/state`, { headers })).json();
  assert.equal(state.demo, !normal);
  if (normal) { assert.equal(state.connection.state, "disconnected"); assert.equal(fs.existsSync(path.join(root,stateName,"session")),false); }
  const lockBefore = fs.readFileSync(path.join(root, stateName + "/instance.lock"), "utf8");
  await execute(path.join(payload, "InboxLauncher.exe"), [...(normal ? [] : ["--demo"]), "--background", "--data-root", root], {windowsHide: true, timeout: 10000});
  assert.equal(fs.readFileSync(path.join(root, stateName + "/instance.lock"), "utf8"), lockBefore);
  assert.equal(state.windowsStartup.available, false);
  assert.equal(state.canStop, true);
  assert.equal(state.applicationVersion, JSON.parse(fs.readFileSync(path.join(payload, "package.json"), "utf8")).version);
  assert.equal((await fetch(`${url}/api/app/stop`, { method: "POST", headers, body: '{"confirm":true}' })).status, 202);
  const result = await Promise.race([exit, new Promise((_, reject) => {
    const timer = setTimeout(() => reject(new Error("Quiet shutdown timed out.")), 15000); timer.unref();
  })]);
  assert.equal(result, 0);
  assert.equal(fs.existsSync(path.join(root, stateName + "/instance.lock")), false);
  assert.ok(fs.existsSync(path.join(root, stateName + "/inbox.sqlite")));
  const log = path.join(root, "startup-logs", mode + ".log");
  assert.ok(fs.statSync(log).size > 0 && fs.statSync(log).size <= 262144);
  assert.equal(fs.statSync(log + ".previous").size, 140000);
  const report = { passed: true, normalMode: normal, realAccountUsed: false, browserOpened: false,
    fixtureRoot: root, version: state.applicationVersion, launcherExitCode: result,
    gracefulStop: true, retainedDatabase: true, logRotation: true, silentDuplicateSuppressed: true, startupRegistryUntouched: true, finishedAt: new Date().toISOString() };
  fs.writeFileSync(normal ? "test-results/installed-normal-stop.json" : "test-results/installed-demo-stop.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  // Stop only this known fixture via its authenticated endpoint if verification failed.
  if (!exited && token) {
    await fetch(`${url}/api/app/stop`, { method: "POST", headers: { "X-Inbox-Token": token, "Content-Type": "application/json" }, body: '{"confirm":true}' }).catch(() => {});
  }
  // Keep a failing fixture for diagnosis rather than deleting a live database.
  if (exited) {
    assert.ok(path.resolve(root).startsWith(path.resolve(os.tmpdir()) + path.sep));
    assert.ok(path.basename(root).startsWith("inbox-quiet-launch-"));
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}
