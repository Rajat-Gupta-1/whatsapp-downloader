import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { pilotPort } from "../src/standalone-pilot.js";

const temporaryParent = fs.realpathSync.native(os.tmpdir());
const fixture = fs.mkdtempSync(path.join(temporaryParent, "inbox-desktop-smoke-"));
const origin = `http://127.0.0.1:${pilotPort}`;
const run = args => spawn(process.execPath, args, {
  windowsHide: true, stdio: "ignore", env: { ...process.env, LOCALAPPDATA: fixture },
});
const read = (route, options) => fetch(origin + route, { ...options, signal: AbortSignal.timeout(2000) });
const checkQr = process.argv.includes("--qr");
const collector = run(["src/main.js", "--standalone-pilot"]);
const exited = once(collector, "exit");
let post;
let finished = false;
try {
  let page;
  for (let attempt = 0; attempt < 80; attempt++) {
    if (collector.exitCode !== null) throw new Error("Pilot collector exited. Check whether the pilot port is occupied.");
    try { page = await read("/"); break; } catch { await delay(250); }
  }
  assert.equal(page?.headers.get("x-inbox-edition"), "standalone-pilot");
  const token = (await page.text()).match(/\b[a-f\d]{64}\b/)?.[0];
  assert.ok(token);
  const headers = { "content-type": "application/json", "x-inbox-token": token, origin };
  const state = async () => (await read("/api/state", { headers })).json();
  const initial = await state();
  assert.equal(initial.connectionBrowser, null);
  assert.equal(initial.connection.state, "disconnected");
  assert.equal(initial.downloadFolder.toLowerCase(), path.join(fixture, "WhatsappDownloaderPilot", "downloads").toLowerCase());
  post = (route, body = {}) => read(route, { method: "POST", headers, body: JSON.stringify(body) });
  const desktop = run(["pilot/launch.js", "--verify"]);
  const [desktopCode] = await once(desktop, "exit");
  assert.equal(desktopCode, 0, "Hidden embedded dashboard must load");
  assert.equal((await state()).connection.state, "disconnected", "Window closes independently of collector");
  if (checkQr) {
    assert.equal((await post("/api/connect")).status, 202);
    let reachedQr = false;
    for (let attempt = 0; attempt < 90; attempt++) {
      const { connection } = await state();
      if (connection.state === "qr") { reachedQr = true; break; }
      if (connection.state === "error" || connection.state === "linkRequired") throw new Error(connection.detail);
      await delay(1000);
    }
    assert.ok(reachedQr, "WhatsApp must expose a fresh QR");
  }
  finished = true;
} finally {
  try { if (post) await post("/api/app/stop", { confirm: true }); } catch {}
  const [exitCode] = await Promise.race([exited, delay(10000, [null], { ref: false })]);
  if (exitCode === null && collector.exitCode === null) collector.kill();
  if (finished) {
    assert.equal(exitCode, 0);
    console.log("Embedded dashboard loaded and closed; isolated collector remained available and stopped cleanly.");
    if (checkQr) console.log("Direct WhatsApp connection reached QR; no account linked.");
  }
  if (collector.exitCode !== null && path.dirname(fs.realpathSync.native(fixture)) === temporaryParent) {
    try { fs.rmSync(fixture, { recursive: true }); } catch { console.log("Temporary fixture retained for Windows file cleanup."); }
  }
}
