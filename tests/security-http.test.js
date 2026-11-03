import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import net from "node:net";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { HistoricalImports } from "../src/services/historical-imports.js";
import { createControlServer } from "../src/server/control-server.js";
import { projectFolder } from "../src/configuration.js";

async function fixture(context) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-security-http-"));
  const reservation = net.createServer(); await new Promise(r => reservation.listen(0, "127.0.0.1", r));
  const port = reservation.address().port; await new Promise(r => reservation.close(r));
  const configuration = { port, demo: false, stateFolder: path.join(root, ".local"), downloadFolder: path.join(root, "default"),
    timeZone: "UTC", maximumDownloadAttempts: 1, maximumFileSizeMegabytes: 1, retryDelaySeconds: 1,
    maximumHistoryImportMessages: 100, recoveryIntervalSeconds: 300 };
  fs.mkdirSync(configuration.stateFolder);
  const store = new DownloadStore(path.join(root, "fixture.sqlite"));
  const actions = [];
  const source = { status: { state: "ready", detail: "Fixture only" }, isReady: () => true,
    connect: async () => actions.push("connect"), unlink: async () => actions.push("unlink"),
    listGroups: async () => [{ groupId: "111@g.us", groupName: "First" }, { groupId: "222@g.us", groupName: "Second" }],
    fetchHistory: async () => ({ messages: [], boundaryReached: false, detail: "fixture" }) };
  const downloader = new AttachmentDownloader({ store, source, configuration });
  const imports = new HistoricalImports({ store, source, downloader, configuration });
  let releasePicker;
  const server = createControlServer({ store, source, downloader, historyImports: imports, configuration,
    publicFolder: path.join(projectFolder, "public"), folderChooser: async () => {
      actions.push("picker"); return new Promise(resolve => { releasePicker = resolve; });
    } });
  await new Promise(r => server.listen(port, "127.0.0.1", r));
  const request = ({ route = "/api/state", method = "GET", token = accessToken, headers = {}, body } = {}) => new Promise((resolve, reject) => {
    const supplied = { Host: `127.0.0.1:${port}`, "Content-Type": "application/json", ...headers };
    if (token !== null) supplied["X-Inbox-Token"] = token;
    for (const key of Object.keys(supplied)) if (supplied[key] === null) delete supplied[key];
    const call = http.request({ host: "127.0.0.1", port, path: route, method, headers: supplied }, response => {
      let text = ""; response.setEncoding("utf8"); response.on("data", chunk => { text += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, text }));
    });
    call.on("error", reject); if (body !== undefined) call.write(body); call.end();
  });
  let accessToken = null;
  accessToken = (await request({ route: "/", token: null })).text.match(/name="inbox-token" content="([a-f0-9]{64})"/)[1];
  context.after(async () => {
    releasePicker?.(null); server.closeAllConnections(); await new Promise(r => server.close(r));
    await imports.stop(); await downloader.stop(); store.close(); fs.rmSync(root, { recursive: true, force: true });
  });
  return { root, server, store, actions, request, accessToken, configuration, releasePicker: () => releasePicker(null) };
}

test("Security HTTP access and unintended-action matrix", async context => {
  const f = await fixture(context);
  const cases = [
    ["SEC-HTTP-001 no token", { token: null }, 403],
    ["SEC-HTTP-002 empty token", { token: "" }, 403],
    ["SEC-HTTP-003 nonhex token", { token: "z".repeat(64) }, 403],
    ["SEC-HTTP-004 short token", { token: "a".repeat(63) }, 403],
    ["SEC-HTTP-005 long token", { token: "a".repeat(65) }, 403],
    ["SEC-HTTP-006 incorrect token", { token: "0".repeat(64) }, 403],
    ["SEC-HTTP-007 foreign origin", { headers: { Origin: "https://evil.invalid" } }, 403],
    ["SEC-HTTP-008 opaque origin", { headers: { Origin: "null" } }, 403],
    ["SEC-HTTP-009 other loopback origin", { headers: { Origin: "http://localhost" } }, 403],
    ["SEC-HTTP-010 foreign Host", { headers: { Host: "evil.invalid" } }, 403],
    ["SEC-HTTP-011 localhost Host alias", { headers: { Host: "localhost" } }, 403],
    ["SEC-HTTP-012 spoofed suffix Host", { headers: { Host: "127.0.0.1.evil.invalid" } }, 403],
    ["SEC-HTTP-013 token in query is insufficient", { route: "/api/state?token=" + f.accessToken, token: null }, 403],
    ["SEC-HTTP-014 token in cookie is insufficient", { token: null, headers: { Cookie: "token=" + f.accessToken } }, 403],
    ["SEC-HTTP-015 GET cannot unlink", { route: "/api/account/unlink" }, 404],
    ["SEC-HTTP-016 DELETE cannot mutate", { route: "/api/groups/save", method: "DELETE" }, 404],
    ["SEC-HTTP-017 PUT cannot mutate", { route: "/api/connect", method: "PUT" }, 404],
    ["SEC-HTTP-018 CORS preflight not enabled", { route: "/api/connect", method: "OPTIONS", headers: { Origin: "https://evil.invalid" } }, 403],
    ["SEC-HTTP-019 malformed JSON", { route: "/api/connect", method: "POST", body: "{" }, 400],
    ["SEC-HTTP-020 oversized JSON", { route: "/api/connect", method: "POST", body: JSON.stringify({ data: "a".repeat(17000) }) }, 400],
    ["SEC-HTTP-021 null cannot start connection", { route: "/api/connect", method: "POST", body: "null" }, 400],
    ["SEC-HTTP-022 array cannot start connection", { route: "/api/connect", method: "POST", body: "[]" }, 400],
    ["SEC-HTTP-023 boolean cannot start connection", { route: "/api/connect", method: "POST", body: "false" }, 400],
    ["SEC-HTTP-024 string cannot start connection", { route: "/api/connect", method: "POST", body: '"connect"' }, 400],
    ["SEC-HTTP-025 wrong content type", { route: "/api/connect", method: "POST", body: "{}", headers: { "Content-Type": "text/plain" } }, 400],
    ["SEC-HTTP-026 missing content type", { route: "/api/connect", method: "POST", body: "{}", headers: { "Content-Type": null } }, 400],
    ["SEC-HTTP-027 unconfirmed logout", { route: "/api/account/unlink", method: "POST", body: "{}" }, 400],
    ["SEC-HTTP-028 string confirmation rejected", { route: "/api/account/unlink", method: "POST", body: '{"confirm":"true"}' }, 400],
    ["SEC-HTTP-029 unconfigured group unlink", { route: "/api/groups/unlink", method: "POST", body: '{"groupId":"999@g.us","confirm":true}' }, 400],
    ["SEC-HTTP-030 real-mode demo route blocked", { route: "/api/demo/send", method: "POST", body: "{}" }, 404],
    ["SEC-HTTP-031 unknown folder route cannot open arbitrary path", { route: "/api/folder/open", method: "POST", body: '{"groupId":"999@g.us","path":"C:/"}' }, 400],
  ];
  for (const [name, request, expected] of cases) await context.test(name, async () => {
    const actions = f.actions.length;
    const result = await f.request(request);
    assert.equal(result.status, expected, result.text);
    assert.equal(f.actions.length, actions, "Rejected requests must not trigger connection/logout/picker.");
  });
  for (const [index, route] of ["/config.json", "/.local/inbox.sqlite", "/.local/session/session/Default/Cookies", "/src/main.js", "/installer/client-invoice-inbox.iss", "/dist/private.exe", "/../config.json", "/%2e%2e/config.json", "/BUILD_MANIFEST.json"].entries())
    await context.test(`SEC-PRIVATE-${index + 1} private/traversal route ${route}`, async () => {
      assert.equal((await f.request({ route })).status, 404);
    });
  await context.test("SEC-HTTP-032 loopback and security headers", async () => {
    assert.equal(f.server.address().address, "127.0.0.1");
    for (const route of ["/", "/activity", "/app.js", "/activity.js", "/control-panel.js", "/api/state"]) {
      const response = await f.request({ route }); assert.equal(response.status, 200);
      assert.equal(response.headers["cache-control"], "no-store");
      assert.equal(response.headers["x-content-type-options"], "nosniff");
      assert.equal(response.headers["referrer-policy"], "no-referrer");
      assert.match(response.headers["content-security-policy"], /frame-ancestors 'none'/);
      assert.match(response.headers["content-security-policy"], /script-src 'self'/);
      assert.equal(response.headers["access-control-allow-origin"], undefined);
    }
  });
  await context.test("SEC-HTTP-033 tokens differ between server instances", async () => {
    const second = await fixture(context); assert.notEqual(second.accessToken, f.accessToken);
    assert.equal((await second.request({ token: f.accessToken })).status, 403);
  });
  await context.test("SEC-HTTP-034 picker is serialized and cancellation creates nothing", async () => {
    const pending = f.request({ route: "/api/folders/choose", method: "POST", body: "{}" });
    while (!f.actions.includes("picker")) await new Promise(r => setImmediate(r));
    assert.equal((await f.request({ route: "/api/folders/choose", method: "POST", body: "{}" })).status, 400);
    f.releasePicker(); assert.deepEqual(JSON.parse((await pending).text), { folderPath: null });
    assert.equal(f.store.listGroups().length, 0);
  });
  await f.request({ route: "/api/groups/refresh", method: "POST", body: "{}" });
  const folder = path.join(f.root, "client"); fs.mkdirSync(folder);
  const group = { groupId: "111@g.us", clientName: "Robert'); DROP TABLE groups;--", enabled: true, folderPath: folder };
  await context.test("SEC-SQL-001 SQL-like client labels remain literal data", async () => {
    assert.equal((await f.request({ route: "/api/groups/save", method: "POST", body: JSON.stringify(group) })).status, 200);
    assert.equal(f.store.getGroup(group.groupId).clientName, group.clientName);
    assert.equal(f.store.listGroups().length, 1);
  });
  for (const [index, value] of [
    { ...group, groupId: "../escape" },
    { ...group, enabled: "false" },
    { ...group, preserveMonitoring: "false" },
    { ...group, useSuggestedFolder: "true" },
    { ...group, folderPath: f.configuration.stateFolder },
    { ...group, folderPath: path.join(f.root, "missing") },
    { ...group, groupId: "222@g.us" },
  ].entries()) await context.test(`SEC-INPUT-${index + 1} reject invalid or conflicting mapping`, async () => {
    assert.equal((await f.request({ route: "/api/groups/save", method: "POST", body: JSON.stringify(value) })).status, 400);
    assert.equal(f.store.listGroups().length, 1); assert.equal(f.store.getGroup(group.groupId).enabled, 1);
  });
  await context.test("SEC-SQL-002 injected retry ID cannot alter database", async () => {
    assert.equal((await f.request({ route: "/api/downloads/retry", method: "POST", body: '{"messageId":"x\u0027; DROP TABLE downloads;--"}' })).status, 400);
    assert.equal(f.store.summary().saved, 0);
  });
  await context.test("SEC-HTTP-035 no unexpected pending jobs or download rows after negative matrix", () => {
    assert.equal(f.store.recentDownloads().length, 0);
    assert.equal(f.store.historyImports().length, 0);
  });
});
