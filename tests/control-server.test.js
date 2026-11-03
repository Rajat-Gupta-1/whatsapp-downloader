import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import http from "node:http";
import { DownloadStore } from "../src/storage/download-store.js";
import { createControlServer } from "../src/server/control-server.js";
import { projectFolder } from "../src/configuration.js";

test("control API enforces local access and accepts only account-discovered group mappings", async (context) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-server-"));
  const store = new DownloadStore(path.join(root, "test.sqlite"));
  // Reserve a currently free local port before building the host-checked server.
  const reservation = net.createServer();
  await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
  const port = reservation.address().port;
  await new Promise((resolve) => reservation.close(resolve));
  const configuration = {
    port,
    downloadFolder: path.join(root, "downloads"),
    demo: false,
  };
  const source = {
    status: { state: "ready" },
    isReady() {
      return this.status.state === "ready";
    },
    listGroups: async () => [
      { groupId: "111111@g.us", groupName: "Invoices" },
      { groupId: "222222@g.us", groupName: "Invoices" },
    ],
  };
  let recoveryCalls = 0;
  let shutdownCalls = 0;
  let startupCalls = 0;
  const startupStatus = {available: true, enabled: false, registered: false, detail: "Fixture"};
  const recovery = {
    running: null,
    run: async () => {
      recoveryCalls++;
    },
  };
  const server = createControlServer({
    store,
    source,
    downloader: { kick() {} },
    recovery,
    configuration,
    publicFolder: path.join(projectFolder, "public"),
    shutdown: async () => { shutdownCalls++; },
    windowsStartup: {status: startupStatus, async setEnabled(enabled) {startupCalls++; startupStatus.enabled=enabled;startupStatus.registered=enabled;}},
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  context.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    store.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  const url = `http://127.0.0.1:${port}`;
  const index = await (await fetch(url)).text();
  const token = index.match(/name="inbox-token" content="([a-f0-9]+)"/)[1];
  assert.ok(token.length === 64);
  const request = (route, body, extraHeaders = {}) =>
    fetch(`${url}/api/${route}`, {
      method: body ? "POST" : "GET",
      headers: {
        "X-Inbox-Token": token,
        "Content-Type": "application/json",
        ...extraHeaders,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  assert.equal((await fetch(`${url}/api/state`)).status, 403);
  assert.equal(
    (await request("state", undefined, { "X-Inbox-Token": "z".repeat(64) }))
      .status,
    403,
  );
  assert.equal(
    (await request("state", undefined, { Origin: "https://unrelated.example" }))
      .status,
    403,
  );
  const otherHostStatus = await new Promise((resolve, reject) => {
    http
      .get(
        `${url}/api/state`,
        {
          headers: {
            Host: `unrelated.example:${port}`,
            "X-Inbox-Token": token,
          },
        },
        (response) => {
          response.resume();
          resolve(response.statusCode);
        },
      )
      .on("error", reject);
  });
  assert.equal(otherHostStatus, 403);
  const unverified = await request("groups/save", {
    groupId: "333333@g.us",
    clientName: "Unknown",
    enabled: true,
  });
  assert.equal(unverified.status, 400);
  assert.equal((await request("groups/refresh", {})).status, 200);
  for (const groupId of ["111111@g.us", "222222@g.us"]) {
    const folderPath = path.join(root, groupId.replace("@g.us", ""));
    fs.mkdirSync(folderPath);
    assert.equal(
      (
        await request("groups/save", {
          groupId,
          clientName: "Same Client",
          enabled: true,
          folderPath,
        })
      ).status,
      200,
    );
  }
  const state = await (await request("state")).json();
  assert.equal(state.recovery.length, 2);
  assert.match(state.applicationVersion, /^\d+\.\d+\.\d+$/);
  assert.equal(state.canStop, true);
  assert.equal(state.historyMaximumDays, 91);
  for (const enabled of [undefined, null, "true", 1]) assert.equal((await request("app/startup", {enabled})).status, 400);
  assert.equal(startupCalls, 0);
  assert.equal((await request("app/startup", {enabled:true})).status, 200);
  assert.equal(startupCalls, 1);
  assert.equal((await request("state?status=DROP%20TABLE%20downloads")).status, 400);
  assert.equal((await request("state?status=failed")).status, 200);
  for (const confirm of [undefined, false, "true"])
    assert.equal((await request("app/stop", { confirm })).status, 400);
  assert.equal(shutdownCalls, 0);
  assert.equal((await request("app/stop", { confirm: true })).status, 202);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(shutdownCalls, 1);
  assert.equal((await fetch(`${url}/logo.svg`)).status, 200);
  assert.equal((await fetch(`${url}/team-guide`)).status, 200);
  assert.equal(state.recoveryRunning, false);
  assert.equal((await request("recovery/run", {})).status, 202);
  assert.ok(recoveryCalls >= 1);
  source.status.state = "disconnected";
  assert.equal((await request("recovery/run", {})).status, 400);
  source.status.state = "ready";
  assert.equal(state.groups.length, 2);
  assert.notEqual(state.groups[0].folderName, state.groups[1].folderName);
  for (const group of state.groups)
    assert.ok(
      fs.existsSync(group.destinationPath),
    );
  assert.equal(
    (
      await request("groups/save", {
        groupId: "../escape",
        clientName: "Unknown",
        enabled: true,
      })
    ).status,
    400,
  );
  assert.equal(
    (await request("demo/send", { groupId: "111111@g.us" })).status,
    404,
  );
});
