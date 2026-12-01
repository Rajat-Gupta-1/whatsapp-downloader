import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { DownloadStore } from "../src/storage/download-store.js";
import { DemoConnection } from "../src/whatsapp/demo-connection.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { HistoricalImports } from "../src/services/historical-imports.js";
import { createControlServer } from "../src/server/control-server.js";
import { projectFolder } from "../src/configuration.js";

test("folder and historical API requires explicit scoped requests and retains old destinations", async context => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-folder-api-"));
  const reservation = net.createServer(); await new Promise(resolve => reservation.listen(0, "127.0.0.1", resolve));
  const port = reservation.address().port; await new Promise(resolve => reservation.close(resolve));
  const configuration = { port, demo: true, downloadFolder: path.join(root, "default"), stateFolder: path.join(root, ".local"),
    timeZone: "UTC", maximumDownloadAttempts: 1, maximumFileSizeMegabytes: 1, retryDelaySeconds: 1,
    recoveryIntervalSeconds: 300, maximumHistoryImportMessages: 100 };
  const store = new DownloadStore(path.join(root, "test.sqlite"));
  const source = new DemoConnection(); await source.connect();
  const downloader = new AttachmentDownloader({ store, source, configuration });
  const historyImports = new HistoricalImports({ store, source, downloader, configuration });
  source.on("message", message => downloader.receive(message));
  const folders = ["first", "second"].map(name => { const file = path.join(root, name); fs.mkdirSync(file); return fs.realpathSync.native(file); });
  let pickerCalls = 0;
  const server = createControlServer({ store, source, downloader, historyImports, configuration,
    publicFolder: path.join(projectFolder, "public"), folderChooser: async () => { pickerCalls++; return folders[0]; } });
  await new Promise(resolve => server.listen(port, "127.0.0.1", resolve));
  context.after(async () => { server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
    await historyImports.stop(); await downloader.stop(); await source.stop(); store.close(); fs.rmSync(root, { recursive: true, force: true }); });
  const url = `http://127.0.0.1:${port}`;
  const html = await (await fetch(url)).text(); const token = html.match(/name="inbox-token" content="([a-f0-9]+)"/)[1];
  const request = async (route, body) => {
    const response = await fetch(`${url}/api/${route}`, { method: body ? "POST" : "GET",
      headers: { "X-Inbox-Token": token, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, value: await response.json() };
  };
  assert.equal((await fetch(`${url}/api/folders/choose`, { method: "POST" })).status, 403);
  assert.equal(pickerCalls, 0);
  assert.equal((await fetch(url + "/api/diagnostics/send", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
  })).status, 403);
  assert.equal((await request("folders/choose", {})).value.folderPath, folders[0]);
  assert.equal(pickerCalls, 1);
  const { groups } = (await request("groups/refresh", {})).value;
  const group = { groupId: groups[0].groupId, clientName: "First", enabled: true };
  assert.equal((await request("groups/save", group)).status, 400);
  assert.equal((await request("groups/save", { ...group, folderPath: folders[0] })).status, 200);
  const blockBody = { groupId: group.groupId, numbers: ["+91 98765 43210"] };
  assert.equal((await fetch(url + "/api/groups/blocked-senders", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(blockBody),
  })).status, 403);
  assert.equal((await fetch(url + "/api/groups/blocked-senders", {
    method: "POST", headers: { "Content-Type": "application/json", "X-Inbox-Token": token, Origin: "https://untrusted.example" },
    body: JSON.stringify(blockBody),
  })).status, 403);
  assert.equal((await request("groups/blocked-senders", blockBody)).status, 200);
  assert.deepEqual((await request("state")).value.groups[0].blockedSenders, ["919876543210"]);
  assert.equal((await request("groups/blocked-senders", { ...blockBody, numbers: ["bad"] })).status, 400);
  assert.deepEqual(store.blockedSenderNumbers(group.groupId), ["919876543210"]);
  assert.equal((await request("groups/blocked-senders", { ...blockBody, groupId: "333@g.us" })).status, 400);
  assert.equal((await request("groups/blocked-senders", { ...blockBody, numbers: [] })).status, 200);
  assert.equal((await request("history/import", { groupId: group.groupId, startDate: "bad", endDate: "2020-01-02" })).status, 400);
  source.sendExample(group.groupId, false, { timestamp: Date.parse("2020-01-02T12:00:00Z") / 1000 });
  assert.equal(store.summary().saved, 0);
  assert.equal((await request("history/import", { groupId: group.groupId, startDate: "2020-01-02", endDate: "2020-01-02" })).status, 202);
  await historyImports.running; while (downloader.running) await downloader.running;
  const old = store.recentDownloads()[0];
  assert.equal(old.status, "saved"); assert.equal(old.destinationPath, folders[0]);
  assert.equal((await request("groups/save", { ...group, folderPath: folders[1] })).status, 200);
  assert.equal(store.getDownload(old.messageId).destinationPath, folders[0]);
  assert.equal(fs.existsSync(path.join(folders[0], old.filePath)), true);
  assert.equal((await request("groups/save", { groupId: groups[1].groupId, clientName: "Second", enabled: true, folderPath: folders[0] })).status, 400);
  assert.equal(store.historyImports()[0].status, "incomplete");
  await request("groups/save", { ...group, enabled: false });
  await request("groups/save", { ...group, enabled: true, preserveMonitoring: true, folderPath: folders[1] });
  assert.equal(store.getGroup(group.groupId).enabled, 0, "Editing a folder must not apply stale monitoring state.");
  assert.equal((await request("history/import", { groupId: group.groupId, startDate: "2020-01-02", endDate: "2020-01-02" })).status, 400);
  assert.equal((await request("groups/unlink", { groupId: group.groupId })).status, 400);
  assert.equal(store.listGroups().length, 1);
  assert.equal((await request("groups/unlink", { groupId: group.groupId, confirm: true })).status, 200);
  assert.equal(store.listGroups().length, 0);
  assert.equal(store.getDownload(old.messageId).status, "saved");
  assert.equal(fs.existsSync(path.join(folders[0], old.filePath)), true);
  assert.equal((await request("groups/save", { ...group, folderPath: folders[1], preserveMonitoring: true })).status, 200);
  assert.equal(store.getGroup(group.groupId).enabled, 1);
  assert.equal((await request("account/unlink", {})).status, 400);
  assert.equal(source.isReady(), true);
  assert.equal((await request("account/unlink", { confirm: true })).status, 200);
  assert.equal(source.isReady(), false);
  assert.equal(store.listGroups().length, 1);

  const activity = await fetch(url + "/activity");
  assert.equal(activity.status, 200);
  const activityHtml = await activity.text();
  assert.match(activityHtml, /activity.js/); assert.doesNotMatch(activityHtml, /id="group-form"/);
  assert.doesNotMatch(html, /id="activity"/);
  configuration.suggestedClientFolderRoot = path.join(root, "Fixture Downloads");
  fs.mkdirSync(configuration.suggestedClientFolderRoot);
  const suggested = (await request("folders/suggest", { clientName: "New Client" })).value.folderPath;
  assert.equal(suggested, path.join(configuration.suggestedClientFolderRoot, "New Client"));
  assert.equal(fs.existsSync(suggested), false);
  await source.connect(); await request("groups/refresh", {});
  const secondGroup = { groupId: groups[1].groupId, clientName: "New Client", enabled: true, useSuggestedFolder: true, folderPath: suggested };
  assert.equal((await request("groups/save", secondGroup)).status, 200);
  assert.ok(fs.existsSync(suggested));
  assert.equal((await request("groups/save", { ...secondGroup, groupId: groups[0].groupId })).status, 400);
  assert.equal((await request("groups/save", { ...secondGroup, folderPath: path.join(root, "unapproved-new") })).status, 400);

});
