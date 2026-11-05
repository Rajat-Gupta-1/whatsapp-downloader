import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { WindowsStartup, createStartupRegistry, canManageWindowsStartup } from "../src/windows/windows-startup.js";

function fixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-startup-"));
  context.after(() => { assert.equal(path.dirname(root), path.resolve(os.tmpdir())); assert.ok(path.basename(root).startsWith("inbox-startup-")); fs.rmSync(root, { recursive: true, force: true }); });
  let value = null;
  let writes = 0;
  const registry = { async read() { return value; }, async write(next) { value = next; writes++; }, async remove() { value = null; writes++; } };
  const setupChoicePath = path.join(root, "setup-choice.json"); fs.writeFileSync(setupChoicePath, JSON.stringify({enabled:true,revision:"test-setup-1"}));
  const options = { setupChoicePath, available: true, launcherPath: path.join(root, "Program files with spaces", "InboxLauncher.exe"), stateFolder: root, registry };
  return { root, registry, options, value: () => value, writes: () => writes, change: next => { value = next; } };
}

test("setup-approved startup quotes its own launcher, persists an opt-out and updates only its remembered command", async context => {
  const f = fixture(context); const startup = new WindowsStartup(f.options);
  await startup.initialize();
  assert.equal(startup.status.registered, true);
  assert.match(f.value(), /^".*Program files with spaces.*InboxLauncher\.exe" --background$/);
  await startup.setEnabled(false); assert.equal(f.value(), null);
  const reopened = new WindowsStartup(f.options); await reopened.initialize();
  assert.equal(reopened.status.enabled, false); assert.equal(reopened.status.registered, false);
  await reopened.setEnabled(true);
  const remapped = new WindowsStartup({ ...f.options, launcherPath: path.join(f.root, "New program", "InboxLauncher.exe") });
  await remapped.initialize();
  assert.equal(f.value(), remapped.command); assert.equal(remapped.status.registered, true);
});

test("startup cannot overwrite foreign entries, accept string flags or modify anything in unavailable source/demo mode", async context => {
  const f = fixture(context); f.change('"C:\\Other application.exe" --run');
  const startup = new WindowsStartup(f.options);
  await assert.rejects(() => startup.setEnabled(true), /different command/);
  assert.equal(f.writes(), 0);
  await assert.rejects(() => startup.setEnabled("true"), /true or false/);
  const unavailable = new WindowsStartup({ ...f.options, available: false });
  await unavailable.initialize();
  await assert.rejects(() => unavailable.setEnabled(true), /installed normal app/);
  assert.equal(f.writes(), 0);
});

test("setup permission is applied once per setup revision and later operator changes are retained", async context => {
  const f = fixture(context); const startup = new WindowsStartup(f.options);
  fs.writeFileSync(f.options.setupChoicePath, JSON.stringify({enabled:false,revision:"setup-denied"}));
  await startup.initialize(); assert.equal(startup.status.registered, false); assert.equal(f.value(), null);
  await startup.setEnabled(true);
  const reopened = new WindowsStartup(f.options); await reopened.initialize(); assert.equal(reopened.status.registered, true);
  fs.writeFileSync(f.options.setupChoicePath, JSON.stringify({enabled:false,revision:"next-setup-denied"}));
  const updated = new WindowsStartup(f.options); await updated.initialize(); assert.equal(updated.status.registered, false);
});

test("missing setup permission cannot inherit an older enabled preference or change Windows startup", async context => {
  const f = fixture(context);
  const startup = new WindowsStartup(f.options);
  fs.writeFileSync(startup.preferencePath, JSON.stringify({ enabled: true, command: startup.command }));
  fs.unlinkSync(f.options.setupChoicePath);
  await startup.initialize();
  assert.equal(startup.status.enabled, false);
  assert.equal(startup.status.registered, false);
  assert.equal(startup.status.error, true);
  assert.match(startup.status.detail, /permission is missing/);
  assert.equal(f.writes(), 0);
  await assert.rejects(() => startup.setEnabled(true), /Run setup again/);
});

test("denied Windows startup changes stay visibly unregistered and malformed preferences never modify the registry", async context => {
  const f = fixture(context);
  f.registry.write = async () => { throw new Error("Fixture access denied"); };
  const startup = new WindowsStartup(f.options); await startup.initialize();
  assert.equal(startup.status.registered, false); assert.match(startup.status.detail, /could not/);
  fs.writeFileSync(startup.preferencePath, '{"enabled":"yes"}');
  const invalid = new WindowsStartup(f.options); await invalid.initialize();
  assert.equal(f.writes(), 0); assert.equal(invalid.status.registered, false);
});

test("startup eligibility canonicalizes Windows data aliases and excludes source/demo/custom roots without registering anything", context => {
  const f = fixture(context);
  const target = path.join(f.root, "ClientInvoiceInbox"); fs.mkdirSync(target);
  const alias = path.join(f.root, "Data alias"); fs.symlinkSync(target, alias, "junction");
  const launcherPath = path.join(f.root, "InboxLauncher.exe"); fs.writeFileSync(launcherPath, "fixture, never executed");
  const options = { platform: "win32", localAppData: f.root, launcherPath, configuration: { demo: false, dataRoot: alias } };
  assert.equal(canManageWindowsStartup(options), true);
  assert.equal(canManageWindowsStartup({...options, configuration:{demo:true,dataRoot:alias}}), false);
  assert.equal(canManageWindowsStartup({...options, configuration:{demo:false,dataRoot:f.root}}), false);
  assert.equal(canManageWindowsStartup({...options, launcherPath:path.join(f.root,"missing.exe")}), false);
  assert.equal(f.writes(), 0);
  fs.unlinkSync(alias);
});

test("native registry adapter reads/writes/removes only a disposable test value outside Windows Run", { skip: process.platform !== "win32" }, async context => {
  const run = promisify(execFile);
  const f = fixture(context);
  const executablePath = path.join(f.root, "WindowsStartupEntry.exe");
  await run(path.join(process.env.SystemRoot, "Microsoft.NET/Framework64/v4.0.30319/csc.exe"), ["/nologo", "/target:exe", "/out:" + executablePath, path.resolve("installer/WindowsStartupEntry.cs")], {windowsHide: true});
  const fixtureKey = "Software\\ClientInvoiceInboxTests\\Startup-" + randomUUID();
  const key = "HKCU\\" + fixtureKey;
  await run("reg.exe", ["ADD", key, "/v", "Unrelated", "/t", "REG_SZ", "/d", "retained", "/f"], { windowsHide: true });
  context.after(async () => {
    assert.ok(key.startsWith("HKCU\\Software\\ClientInvoiceInboxTests\\Startup-"));
    await run("reg.exe", ["DELETE", key, "/f"], { windowsHide: true });
  });
  const registry = createStartupRegistry({ executablePath, fixtureKey });
  assert.equal(await registry.read(), null);
  const command = '"C:\\Fixture café 印 program with spaces\\InboxLauncher.exe" --background';
  await registry.write(command); assert.equal(await registry.read(), command);
  await registry.remove(); assert.equal(await registry.read(), null);
  const desktopRegistry = createStartupRegistry({ executablePath, fixtureKey, desktopPilot: true });
  const desktopCommand = '"C:\\Fixture Desktop\\StandaloneLauncher.exe" --background';
  await desktopRegistry.write(desktopCommand);
  assert.equal(await desktopRegistry.read(), desktopCommand);
  await desktopRegistry.remove();
  assert.equal(await registry.read(), null);
  const untouched = await run("reg.exe", ["QUERY", key, "/v", "Unrelated"], { windowsHide: true });
  assert.match(untouched.stdout, /retained/);
});
