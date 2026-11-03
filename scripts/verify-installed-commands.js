import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const payload = path.resolve(process.argv[2]);
const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-installed-commands-"));
const results = [];
let activePanel;
let passed = false;
const environment = { ...process.env };
delete environment.WHATSAPP_BROWSER_PATH;

try {
  for (const demo of [false, true]) {
    const dataRoot = path.join(root, demo ? "Demo data" : "Normal data");
    fs.mkdirSync(dataRoot);
    const reservation = net.createServer(); await new Promise(resolve => reservation.listen(0, "127.0.0.1", resolve));
    const port = reservation.address().port; await new Promise(resolve => reservation.close(resolve));
    const settings = JSON.parse(fs.readFileSync(path.join(payload, "config/default-settings.json")));
    settings.port = demo ? port - 1 : port;
    fs.writeFileSync(path.join(dataRoot, "config.json"), JSON.stringify(settings));
    const commandFile = path.join(payload, demo ? "Try Demo.cmd" : "Start Inbox.cmd");
    // Only controlled fixture/program paths enter this command line. No group,
    // filename, invoice content or caller-provided shell fragment is accepted.
    for (const value of [commandFile, dataRoot]) assert.doesNotMatch(value, /["%\r\n]/);
    const runCommand = () => new Promise((resolve, reject) => {
      const child = spawn(process.env.ComSpec || "cmd.exe", ["/d", "/v:off", "/s", "/c",
        `""${commandFile}" --background --data-root "${dataRoot}""`],
        { windowsHide: true, windowsVerbatimArguments: true, stdio: "ignore", env: environment });
      const timer = setTimeout(() => { child.kill(); reject(new Error("Packaged CMD did not return.")); }, 15000);
      child.once("error", error => { clearTimeout(timer); reject(error); });
      child.once("exit", code => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error("Packaged CMD exited with " + code)); });
    });
    await runCommand();
    const url = `http://127.0.0.1:${port}`;
    let token;
    const deadline = Date.now() + 45000;
    while (Date.now() < deadline) {
      try {
        token = (await (await fetch(url, { signal: AbortSignal.timeout(1500) })).text()).match(/name="inbox-token" content="([a-f0-9]+)"/)?.[1];
        if (token) break;
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(token, "Packaged CMD did not start its isolated collector.");
    const headers = { "X-Inbox-Token": token, "Content-Type": "application/json" };
    activePanel = { url, headers };
    const state = await (await fetch(url + "/api/state?view=overview", { headers })).json();
    assert.equal(state.demo, demo); assert.equal(state.windowsStartup.available, false);
    let freshQr = false;
    if (!demo && process.argv.includes("--connect")) {
      assert.equal(JSON.parse(fs.readFileSync(path.join(dataRoot, "config.json"))).browserExecutable, "");
      assert.equal((await fetch(url + "/api/connect", { method: "POST", headers, body: "{}" })).status, 202);
      const linkDeadline = Date.now() + 60000;
      let connection;
      while (Date.now() < linkDeadline) {
        connection = (await (await fetch(url + "/api/state?view=overview", { headers, signal: AbortSignal.timeout(3000) })).json()).connection;
        if (["qr", "error"].includes(connection.state)) break;
        await new Promise(resolve => setTimeout(resolve, 250));
      }
      assert.equal(connection?.state, "qr", connection?.detail || "Fresh installed app did not reach QR.");
      assert.equal(typeof connection.qrCode, "string");
      freshQr = true; // Never print or store the QR credential; never scan/link it.
    }
    const stateFolder = path.join(dataRoot, demo ? ".demo" : ".local");
    const lock = path.join(stateFolder, "instance.lock"); const pid = fs.readFileSync(lock, "utf8");
    await runCommand();
    await new Promise(resolve => setTimeout(resolve, 500));
    assert.equal(fs.readFileSync(lock, "utf8"), pid, "A duplicate CMD must preserve the existing collector.");
    assert.equal((await fetch(url + "/api/app/stop", { method: "POST", headers, body: '{"confirm":true}' })).status, 202);
    const stopDeadline = Date.now() + 15000;
    while (fs.existsSync(lock) && Date.now() < stopDeadline) await new Promise(resolve => setTimeout(resolve, 100));
    assert.equal(fs.existsSync(lock), false); activePanel = null;
    assert.ok(fs.existsSync(path.join(stateFolder, "inbox.sqlite")));
    results.push({ command: path.basename(commandFile), version: state.applicationVersion, started: true, freshDefaultQr: freshQr, realAccountLinked: false, duplicatePreservesPid: true, gracefulStop: true, startupRegistryUntouched: true });
  }
  fs.writeFileSync("test-results/staff-installed-commands.json", JSON.stringify({ passed: true, results }, null, 2));
  console.log(JSON.stringify({ passed: true, results }, null, 2));
  passed = true;
} finally {
  if (activePanel) {
    await fetch(activePanel.url + "/api/app/stop", { method: "POST", headers: activePanel.headers, body: '{"confirm":true}', signal: AbortSignal.timeout(3000) }).catch(() => {});
    // Retain a failing fixture rather than deleting an unverified running DB.
  }
  if (passed) {
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith("inbox-installed-commands-"));
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  } else {
    console.warn("Command verification fixture retained for diagnosis: " + root);
  }
}
