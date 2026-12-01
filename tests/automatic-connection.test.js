import test from "node:test";
import assert from "node:assert/strict";
import { AutomaticConnection } from "../src/services/automatic-connection.js";

test("saved-session startup retries after an offline network, coalesces work and suspends on explicit unlink", async context => {
  let attempts = 0;
  const source = { status: { state: "disconnected" }, async connect() {
    attempts++;
    this.status.state = attempts === 1 ? "error" : "ready";
  } };
  const supervisor = new AutomaticConnection({ source });
  context.after(() => supervisor.stop());
  await supervisor.start(true);
  assert.equal(attempts, 1);
  await supervisor.check();
  assert.equal(source.status.state, "ready");
  assert.equal(attempts, 2);
  source.status.state = "error";
  supervisor.suspend(); await supervisor.check();
  assert.equal(attempts, 2);
  await supervisor.resume(); assert.equal(attempts, 3);
  for (const state of ["qr", "connecting", "syncing", "ready", "unlinking"]) {
    source.status.state = state; await supervisor.check();
  }
  assert.equal(attempts, 3);
});

test("automatic connection waits for one attempt and stops without starting another", async () => {
  let release;
  let attempts = 0;
  const source = { status: { state: "error" }, connect() { attempts++; return new Promise(resolve => { release = resolve; }); } };
  const supervisor = new AutomaticConnection({ source });
  const first = supervisor.start(true); const second = supervisor.check();
  assert.equal(first, second);
  await Promise.resolve(); assert.equal(attempts, 1);
  const stopping = supervisor.stop(); release(); await stopping;
  await supervisor.resume(); assert.equal(attempts, 1);
});

test("explicit Connect can relink an ended session while background retries wait for the operator", async () => {
  let attempts = 0;
  const source = { status: { state: "linkRequired" }, async connect() {
    attempts++;
    this.status.state = "qr";
  } };
  const supervisor = new AutomaticConnection({ source });
  try {
    await supervisor.start(true);
    await supervisor.check();
    assert.equal(attempts, 0);
    await supervisor.resume();
    assert.equal(attempts, 1);
    assert.equal(source.status.state, "qr");
  } finally { await supervisor.stop(); }
});
