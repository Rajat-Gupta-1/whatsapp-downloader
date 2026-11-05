import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { pilotPort } from "../src/standalone-pilot.js";
import { projectFolder } from "../src/configuration.js";

const temporaryParent = fs.realpathSync.native(os.tmpdir());
const fixture = fs.mkdtempSync(path.join(temporaryParent, "inbox-desktop-smoke-"));
const origin = `http://127.0.0.1:${pilotPort}`;
const read = (route, options) => fetch(origin + route, { ...options, signal: AbortSignal.timeout(2000) });
const checkQr = process.argv.includes("--qr");
const command = path.join(projectFolder, "pilot", "Start Desktop Pilot.cmd");
assert.doesNotMatch(command, /["%\r\n]/);
// Explorer does not inherit the development shell's Node PATH.
const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toLowerCase() !== "path"));
const desktop = spawn(process.env.ComSpec || "cmd.exe", ["/d", "/v:off", "/s", "/c", `""${command}""`], {
  windowsHide: true, windowsVerbatimArguments: true, stdio: "ignore", cwd: temporaryParent,
  env: { ...environment, PATH: path.join(process.env.SystemRoot, "System32"), LOCALAPPDATA: fixture, INBOX_DESKTOP_VERIFY: "1" },
});
const desktopExited = once(desktop, "exit");
const lock = path.join(fixture, "WhatsappDownloaderPilot", ".local", "instance.lock");
let post;
let finished = false;
try {
  let page;
  for (let attempt = 0; attempt < 80; attempt++) {
    if (desktop.exitCode) throw new Error("The desktop command could not start.");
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
  assert.ok(fs.existsSync(lock));
  const [desktopCode] = await desktopExited;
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
  if (post) {
    const stopped = await post("/api/app/stop", { confirm: true });
    assert.equal(stopped.status, 202);
    for (let attempt = 0; attempt < 40 && fs.existsSync(lock); attempt++) await delay(250);
  }
  if (finished) {
    assert.ok(!fs.existsSync(lock), "The isolated collector must remove its lock on Stop");
    console.log("CMD started with no Node on PATH. Embedded dashboard closed and isolated collector stopped cleanly.");
    if (checkQr) console.log("Direct WhatsApp connection reached QR; no account linked.");
  }
  if (!fs.existsSync(lock) && desktop.exitCode !== null && path.dirname(fs.realpathSync.native(fixture)) === temporaryParent) {
    try { fs.rmSync(fixture, { recursive: true }); } catch { console.log("Temporary fixture retained for Windows file cleanup."); }
  }
}
