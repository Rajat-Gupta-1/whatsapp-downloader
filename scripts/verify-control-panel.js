import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import net from "node:net";
import { createRequire } from "node:module";
import { projectFolder } from "../src/configuration.js";
import { findBrowser } from "../src/whatsapp/whatsapp-connection.js";
import { DownloadStore } from "../src/storage/download-store.js";
import { DemoConnection } from "../src/whatsapp/demo-connection.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { HistoryRecovery } from "../src/services/history-recovery.js";
import { createControlServer } from "../src/server/control-server.js";
import { HistoricalImports } from "../src/services/historical-imports.js";

// Self-contained headless QA; never uses an operator server, database or session.
const requireFromWhatsApp = createRequire(
  import.meta.resolve("whatsapp-web.js"),
);
const puppeteer = requireFromWhatsApp("puppeteer");
const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-ui-check-"));
const reservation = net.createServer();
await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const configuration = {
  port,
  demo: true,
  downloadFolder: path.join(root, "downloads"),
  timeZone: "Asia/Kolkata",
  maximumFileSizeMegabytes: 1,
  maximumDownloadAttempts: 1,
  retryDelaySeconds: 1,
  maximumRecoveryMessages: 200,
  recoveryIntervalSeconds: 300,
};
const store = new DownloadStore(path.join(root, "test.sqlite"));
const source = new DemoConnection();
const downloader = new AttachmentDownloader({ store, source, configuration });
const recovery = new HistoryRecovery({ store, source, downloader, configuration });
const historyImports = new HistoricalImports({ store, source, downloader, configuration });
configuration.suggestedClientFolderRoot = path.join(root, "Fixture Downloads");
fs.mkdirSync(configuration.suggestedClientFolderRoot);
const selectedFolders = ["client-one", "client-two", "client-one-new"].map((name, index) => {
  if (index === 1) return path.join(fs.realpathSync.native(configuration.suggestedClientFolderRoot), "Sunrise Services");
  const folder = path.join(root, name); fs.mkdirSync(folder); return fs.realpathSync.native(folder);
});
source.on("message", (message) => downloader.receive(message));
let shutdownCalls = 0;
let chosenBrowser = "auto";
let browserChoiceCalls = 0;
const startupStatus = { available: true, enabled: false, registered: false, detail: "Fixture startup off" };
let diagnosticSends = 0;
const diagnosticStatus = { supportId: "fixture-support", localState: "ready", localFolder: path.join(root, "diagnostics"),
  sharedFolder: path.join(root, "Fixture shared logs"), sharedState: "unavailable", lastSharedAt: null };
const server = createControlServer({
  store,
  source,
  downloader,
  recovery,
  historyImports,
  folderChooser: async () => selectedFolders[0],
  shutdown: async () => { shutdownCalls++; },
  connectionBrowser: {
    state() { return { selected: chosenBrowser, choices: [{ id: "auto", label: "Automatic (Chrome first)" }, { id: "chrome", label: "Google Chrome" }], canChange: ["error", "disconnected"].includes(source.status.state) }; },
    select(id) { if (id !== "chrome") throw new Error("Choose the fixture browser."); chosenBrowser = id; browserChoiceCalls++; },
  },
  windowsStartup: { status: startupStatus, async setEnabled(enabled) { startupStatus.enabled = enabled; startupStatus.registered = enabled; startupStatus.detail = enabled ? "Fixture starts silently after sign-in" : "Fixture startup off"; } },
  diagnostics: { status: () => diagnosticStatus, sync() { diagnosticSends++; diagnosticStatus.sharedState = "sent"; },
    record() {} },
  configuration,
  publicFolder: path.join(projectFolder, "public"),
});
let browser;
const outputFolder = path.join(projectFolder, "test-results");
fs.mkdirSync(outputFolder, { recursive: true });
const problems = [];
let currentCheck = "starting the isolated browser";

try {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  browser = await puppeteer.launch({
    executablePath: findBrowser(),
    headless: true,
    args: ["--disable-gpu"],
    userDataDir: path.join(root, "browser-profile"),
  });
  const page = await browser.newPage();
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("favicon.ico"))
      problems.push(message.text());
  });
  await page.setViewport({ width: 1440, height: 1080 });
  await page.goto(`http://127.0.0.1:${port}`, { waitUntil: "networkidle0" });
  const request = (route, body) =>
    page.evaluate(
      async (route, body) => {
        const response = await fetch(`/api/${route}`, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            "X-Inbox-Token": document.querySelector('meta[name="inbox-token"]')
              .content,
            "Content-Type": "application/json",
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        return { status: response.status, result: await response.json() };
      },
      route,
      body,
    );
  const initial = (await request("state")).result;
  assert.equal(await page.$eval("#diagnostic-panel", node => node.hidden), false);
  await page.click("#diagnostic-panel summary");
  assert.match(await page.$eval("#diagnostic-status", node => node.textContent), /Shared folder unavailable/);
  await page.click("#send-diagnostics");
  await page.waitForFunction(() => document.getElementById("diagnostic-status").textContent.includes("Sent to shared folder"));
  assert.equal(diagnosticSends, 1);
  assert.equal(await page.title(), "Whatsapp downloader");
  assert.equal(await page.$eval("main",node=>node.textContent.includes("QR code not appearing?")),false);
  assert.ok(await page.evaluate(()=>Boolean(document.querySelector(".continuity-panel").compareDocumentPosition(document.querySelector('[aria-labelledby="duplicates-title"]')) & Node.DOCUMENT_POSITION_FOLLOWING)));
  assert.equal(await page.$eval('.continuity-panel a',node=>node.getAttribute("href")),"/activity?status=failed");
  assert.equal(await page.$eval("#app-version", element => element.textContent),
    `Whatsapp downloader ${JSON.parse(fs.readFileSync(path.join(projectFolder, "package.json"), "utf8")).version} · DEMO`);
  await Promise.all([page.waitForNavigation(), page.click('a[href="/team-guide#update-app"]')]);
  assert.equal(new URL(page.url()).hash, "#update-app");
  assert.match(await page.$eval("#update-app", node => node.textContent), /Run the newer installer over the existing installation/);
  await page.goto(`http://127.0.0.1:${port}`, {waitUntil: "networkidle0"});
  currentCheck = "connecting the fictional account";
  if (initial.connection.state !== "ready") {
    await page.select("#connection-browser", "chrome");
    await page.click("#connect-button");
  }
  await page.waitForFunction(
    () =>
      document.getElementById("connection-title").textContent ===
      "Connected and listening",
  );
  assert.equal(browserChoiceCalls, 1);
  assert.equal(await page.$eval("#connection-browser", select => select.value), "chrome");
  assert.equal(await page.$eval("#connection-browser", select => select.disabled), true);
  await page.click("#refresh-groups");
  await page.waitForFunction(
    () => document.getElementById("group-select").options.length === 3,
  );
  currentCheck = "searching group options";
  await page.click("#group-picker-button");
  assert.equal(await page.$eval("#group-search", input => input.closest("#group-picker-popup").hidden), false);
  await page.locator("#group-search").fill("sunrise");
  await page.waitForFunction(() => document.querySelectorAll("#group-options button").length === 1);
  await page.locator("#group-search").fill("no-such-group");
  await page.waitForFunction(() => !document.getElementById("group-options-empty").hidden);
  await page.locator("#group-search").fill("");
  await page.waitForFunction(() => document.querySelectorAll("#group-options button").length === 2);
  await page.focus("#group-search");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  assert.equal(await page.$eval("#group-picker-popup", popup => popup.hidden), true);
  assert.notEqual(await page.$eval("#group-select", select => select.value), "");
  await page.click("#group-picker-button");
  await page.screenshot({ path: path.join(outputFolder, "group-dropdown-desktop.png"), fullPage: false });
  await page.keyboard.press("Escape");
  assert.equal(await page.$eval("#group-picker-button", button => button.getAttribute("aria-expanded")), "false");

  for (const [groupId, clientName] of [
    ["120363000001@g.us", "ABC Traders"],
    ["120363000002@g.us", "Sunrise Services"],
  ]) {
    currentCheck = `configuring ${clientName}`;
    const delayedSuggestion = clientName === "Sunrise Services";
    await page.select("#group-select", groupId);
    await page.click("#save-client-group");
    assert.match(await page.$eval("#group-feedback", node => node.textContent), /Enter a client name/);
    if (delayedSuggestion) {
      await page.evaluate(() => {
        const fetchRequest = window.fetch;
        window.fetch = async (route, options) => {
          if (route === "/api/folders/suggest") {
            window.fetch = fetchRequest;
            await new Promise(resolve => { window.releaseSuggestionPreview = resolve; });
          }
          return fetchRequest(route, options);
        };
      });
    }
    if (delayedSuggestion) {
      await page.$eval("#client-name", (input, value) => {
        input.value = value;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }, clientName);
      assert.equal(await page.$eval("#destination-folder", node => node.value), "");
      assert.equal(fs.existsSync(selectedFolders[1]), false);
    } else {
      await page.locator("#client-name").fill(clientName);
      await page.waitForFunction(expected => document.getElementById("destination-folder").value === expected, {}, path.join(configuration.suggestedClientFolderRoot, clientName));
      assert.equal(fs.existsSync(path.join(configuration.suggestedClientFolderRoot, clientName)), false);
      await page.locator("#destination-folder").fill(selectedFolders[0]);
    }
    await page.click('#group-form button[type="submit"]');
    await page.waitForFunction(
      (clientName) =>
        [...document.querySelectorAll(".group-info h3")].some(
          (item) => item.textContent === clientName,
        ),
      {},
      clientName,
    );
    assert.match(await page.$eval("#group-feedback", node => node.textContent), /Client group saved/);
    if (delayedSuggestion) {
      assert.equal(store.getGroup(groupId).destinationPath, selectedFolders[1]);
      await page.evaluate(() => window.releaseSuggestionPreview());
    }
  }
  currentCheck = "saving sender blocks for one group";
  const openSenderRules = async () => {
    const buttons = await page.$$(".group-row:first-child .group-actions button");
    const index = await page.$$eval(".group-row:first-child .group-actions button",
      rows => rows.findIndex(row => row.textContent.startsWith("Blocked senders")));
    await buttons[index].click();
  };
  await openSenderRules();
  await page.locator("#blocked-senders-numbers").fill("+91 98765 43210\n919876543210");
  await page.click("#blocked-senders-save");
  currentCheck = "closing the saved sender dialog";
  await page.waitForFunction(() => !document.getElementById("blocked-senders-dialog").open);
  currentCheck = "updating the saved sender count";
  await page.waitForFunction(() => [...document.querySelectorAll(".group-row:first-child button")].some(button => button.textContent === "Blocked senders (1)"));
  assert.deepEqual(store.blockedSenderNumbers("120363000001@g.us"), ["919876543210"]);
  assert.deepEqual(store.blockedSenderNumbers("120363000002@g.us"), []);
  await openSenderRules();
  await page.locator("#blocked-senders-numbers").fill("bad");
  await page.click("#blocked-senders-save");
  currentCheck = "displaying invalid sender feedback";
  await page.waitForFunction(() => !document.getElementById("blocked-senders-feedback").hidden);
  assert.equal(await page.$eval("#blocked-senders-dialog", node => node.open), true);
  assert.deepEqual(store.blockedSenderNumbers("120363000001@g.us"), ["919876543210"]);
  currentCheck = "cancelling the sender dialog";
  await page.click("#blocked-senders-cancel");
  currentCheck = "reopening the sender dialog";
  await openSenderRules();
  assert.equal(await page.$eval("#blocked-senders-numbers", node => node.value), "+919876543210");
  currentCheck = "checking sender rules on mobile";
  // Resize the open dialog without changing emulation mode, which reloads the page.
  await page.setViewport({ width: 390, height: 844 });
  assert.ok(await page.$eval("#blocked-senders-dialog", node => node.getBoundingClientRect().width <= innerWidth));
  assert.ok(await page.$eval("#blocked-senders-dialog", node => node.scrollWidth <= node.clientWidth + 1));
  await page.screenshot({ path: path.join(outputFolder, "blocked-senders-mobile.png"), fullPage: false });
  currentCheck = "clearing the sender list on mobile";
  await page.locator("#blocked-senders-numbers").fill("");
  await page.locator("#blocked-senders-save").click();
  await page.waitForFunction(() => !document.getElementById("blocked-senders-dialog").open);
  assert.deepEqual(store.blockedSenderNumbers("120363000001@g.us"), []);
  await page.setViewport({ width: 1440, height: 1080 });
  assert.equal(await page.$("#activity"), null, "Activity must not be rendered on Overview.");
  assert.equal(await page.$eval("#group-options", menu => /@g\.us|12036300000/.test(menu.textContent)), false);
  const before = (await request("state")).result.summary;
  currentCheck = "saving the first sample";
  const firstGroup = await page.$(".group-row");
  const buttons = await firstGroup.$$("button");
  await buttons[2].click();
  await page.waitForFunction(
    (before) =>
      Number(document.getElementById("saved-count").textContent) > before,
    {},
    before.saved,
  );
  await request("demo/send", {
    groupId: "120363000001@g.us",
    sameContent: true,
  });
  await request("demo/send", {
    groupId: "120363000001@g.us",
    sameContent: true,
  });
  await request("demo/send", {
    groupId: "120363000002@g.us",
    sameContent: true,
  });
  currentCheck = "finishing saved and duplicate outcomes";
  await page.waitForFunction(
    () =>
      Number(document.getElementById("duplicate-count").textContent) === 1 &&
      Number(document.getElementById("saved-count").textContent) === 3 &&
      Number(document.getElementById("pending-count").textContent) === 0,
  );
  const after = (await request("state")).result;
  assert.ok(after.groups[0].folderName !== after.groups[1].folderName);
  assert.equal(after.summary.failed, 0);
  assert.equal(after.summary.pending, 0);
  assert.equal(after.summary.saved, 3);
  assert.equal(after.summary.duplicate, 1);
  const savedFiles = after.downloads.filter((entry) => entry.status === "saved");
  for (const entry of savedFiles) {
    const group = after.groups.find((group) => group.groupId === entry.groupId);
    const groupRoot = entry.destinationPath || group.destinationPath;
    const savedPath = path.resolve(groupRoot, entry.filePath);
    assert.ok(savedPath.startsWith(groupRoot + path.sep));
    assert.ok(fs.existsSync(savedPath));
    assert.equal(path.dirname(entry.filePath), ".", "New live files must be direct children of the client folder.");
  }
  // Exercise pause/resume and the bounded-recovery UI without opening Explorer.
  const pauseOrResume =
    ".group-row:first-child .group-actions button:nth-child(2)";
  currentCheck = "pausing the first group";
  await page.locator(pauseOrResume).click();
  await page.waitForFunction(() =>
    [...document.querySelectorAll(".group-status")].some(
      (item) => item.textContent === "Paused",
    ),
  );
  await page.click("#history-picker-button");
  assert.ok(await page.$eval("#history-options",node=>[...node.querySelectorAll("button")].some(button=>button.disabled&&button.textContent.includes("paused"))));
  await page.keyboard.press("Escape");
  currentCheck = "resuming the first group";
  await page.locator(pauseOrResume).click();
  await page.waitForFunction(() =>
    [...document.querySelectorAll(".group-status")].every(
      (item) => item.textContent.includes("Monitoring"),
    ),
  );
  currentCheck = "checking incomplete history";
  // Recovery intentionally excludes the current, unfinished second. A fast
  // fixture can reach this check in the same second that monitoring began.
  const monitoringStart = Math.max(...store.listGroups().map(group => store.earliestMonitoringTime(group.groupId)));
  while (Math.floor(Date.now() / 1000) - 1 < monitoringStart)
    await new Promise(resolve => setTimeout(resolve, 25));
  await page.click("#run-recovery");
  await page.waitForFunction(() => {
    const groupResults = [...document.querySelectorAll(".group-recovery")];
    return groupResults.length === 2 && groupResults.every(
      (item) => item.textContent.includes("History check incomplete"),
    );
  });
  currentCheck = "importing an explicit historical date range";
  source.sendExample("120363000001@g.us", false, { timestamp: Date.parse("2020-01-02T12:00:00Z") / 1000 });
  assert.equal(store.summary().saved, 3, "Normal monitoring must not accept the old sample.");
  await page.click("#history-picker-button");
  await page.type("#history-search", "no-such-client");
  assert.equal(await page.$eval("#history-options-empty", node=>node.hidden), false);
  await page.locator("#history-search").fill("ABC");
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
  assert.equal(await page.$eval("#history-group", node=>node.value), "120363000001@g.us");
  await page.click("#start-with-windows");
  await page.waitForFunction(() => document.getElementById("startup-detail").textContent.includes("starts silently"));
  await page.click("#date-range-button");
  await page.select("#calendar-year", "2020");
  await page.select("#calendar-month", "0");
  await page.click('[data-date="2020-01-02"]');
  await page.click('[data-date="2020-01-02"]');
  assert.match(await page.$eval("#range-summary", node => node.textContent), /1 day/);
  await page.click("#range-apply");
  assert.equal(await page.$eval("#history-start", node => node.value), "2020-01-02");
  await page.click("#date-range-button");
  await page.click('[data-range-days="91"]');
  assert.match(await page.$eval("#range-summary", node => node.textContent), /91 days/);
  await page.select("#calendar-year", "2026"); await page.select("#calendar-month", "0");
  await page.click('[data-date="2026-01-15"]');
  await page.click("#calendar-next"); await page.click("#calendar-next");
  assert.equal(await page.$eval('[data-date="2026-04-16"]', node=>node.disabled), true);
  await page.click('[data-date="2026-04-15"]');
  assert.equal(await page.$eval("#range-apply", node => node.disabled), false);
  assert.match(await page.$eval("#range-summary", node => node.textContent), /91 days/);
  assert.equal(await page.$("#range-manual-details"), null);
  await page.screenshot({path: path.join(outputFolder, "range-calendar-desktop.png"), fullPage:false});
  await page.setViewport({width:1366,height:600});
  assert.ok(await page.$eval("#date-range-dialog",node=>node.scrollHeight<=node.clientHeight+1));
  await page.setViewport({width:1440,height:1080});
  await page.click("#range-cancel");
  assert.equal(await page.$eval("#history-start", node => node.value), "2020-01-02");
  await page.click("#start-history-import");
  await page.waitForFunction(() => Number(document.getElementById("saved-count").textContent) === 4 &&
    document.getElementById("history-jobs").textContent.includes("Range check incomplete"));
  currentCheck = "changing a destination without moving old files";
  await page.locator(".group-row:first-child .group-actions button:last-child").click();
  await page.locator("#destination-folder").fill(selectedFolders[2]);
  await page.click('#group-form button[type="submit"]');
  await page.waitForFunction(folder => document.querySelector(".group-folder").textContent.includes(folder), {}, selectedFolders[2]);
  await request("demo/send", { groupId: "120363000001@g.us" });
  await page.waitForFunction(() => Number(document.getElementById("saved-count").textContent) === 5);
  const remapped = (await request("state")).result;
  assert.equal(remapped.historyImports[0].destinationPath, selectedFolders[0]);
  assert.equal(remapped.historyImports[0].relativeFolder, "2020-01-02 to 2020-01-02");
  assert.equal(path.dirname(remapped.downloads.find(entry => entry.sentAt === Date.parse("2020-01-02T12:00:00Z") / 1000).filePath), "2020-01-02 to 2020-01-02");
  for (const entry of remapped.downloads.filter(entry => entry.status === "saved")) {
    assert.ok(selectedFolders.includes(entry.destinationPath));
    assert.ok(fs.existsSync(path.join(entry.destinationPath, entry.filePath)));
  }
  currentCheck = "keeping the recent range requests compact";
  const originalRequest = remapped.historyImports[0];
  for (let index = 1; index <= 6; index++) {
    const request = store.createHistoryImport(originalRequest, originalRequest.createdAt + index);
    store.updateHistoryImport(request.importId, "checked", "Fixture range checked.");
  }
  store.createHistoryImport(originalRequest, originalRequest.createdAt - 1);
  await page.waitForFunction(() => document.querySelectorAll("#history-jobs .history-job").length === 3);
  assert.match(await page.$eval("#history-jobs article", node => node.textContent), /Queued \/ waiting/);
  assert.equal(await page.$eval("#more-history-jobs", node => node.open), false);
  assert.equal(await page.$eval("#more-history-summary", node => node.textContent), "More recent requests (5)");
  await page.click("#more-history-summary");
  assert.equal(await page.$$eval("#older-history-jobs article", rows => rows.length), 5);
  assert.ok(await page.$eval("#older-history-jobs", node => node.scrollHeight > node.clientHeight));
  assert.ok(await page.$("#older-history-jobs button"));
  await page.click("#more-history-summary");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    true,
  );
  await page.screenshot({
    path: path.join(outputFolder, "dashboard-desktop.png"),
    fullPage: true,
  });
  currentCheck = "checking narrow layout and access restrictions";
  await page.setViewport({ width: 390, height: 844, isMobile: true });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    true,
  );
  await page.screenshot({
    path: path.join(outputFolder, "dashboard-mobile.png"),
    fullPage: true,
  });

  await page.click("#group-picker-button");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.screenshot({ path: path.join(outputFolder, "group-dropdown-mobile.png"), fullPage: false });
  await page.keyboard.press("Escape");
  await page.click("#date-range-button");
  await page.click('[data-range-days="91"]');
  assert.ok(await page.$eval("#date-range-dialog", node => node.scrollWidth <= node.clientWidth + 1));
  assert.ok(await page.$eval("#range-apply", node => node.getBoundingClientRect().bottom <= innerHeight));
  await page.setViewport({width:390,height:640,isMobile:true});
  assert.ok(await page.$eval("#date-range-dialog",node=>node.scrollHeight<=node.clientHeight+1));
  await page.screenshot({path: path.join(outputFolder, "range-calendar-mobile.png"), fullPage:false});
  await page.setViewport({width:390,height:844,isMobile:true});
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  currentCheck = "checking the separate activity page";
  await page.click('a[href="/activity"].page-link');
  await page.waitForSelector("#download-rows tr");
  assert.equal(await page.$("#group-form"), null);
  assert.equal(await page.$$eval("#download-rows tr", rows => rows.length), 6);
  assert.equal(await page.$eval("#download-rows", rows => rows.textContent.includes("2020-01-02 to 2020-01-02")), true);
  assert.equal(await page.$eval("#download-rows", rows => rows.textContent.includes("Saved as ")), true);
  assert.equal(await page.$eval("#download-rows", rows => /_[A-Z0-9]{5}\.[A-Za-z0-9]+/.test(rows.textContent)), true);
  await page.screenshot({ path: path.join(outputFolder, "activity-mobile.png"), fullPage: true });
  await page.select("#activity-filter", "failed");
  await page.waitForFunction(() => !document.getElementById("activity-empty").hidden);
  await page.select("#activity-filter", "");
  await page.waitForFunction(() => document.getElementById("activity-empty").hidden);
  await page.click('a[href="/"].page-link');
  await page.waitForSelector(".group-row");
  if (process.argv.includes("--security")) {
    currentCheck = "checking script injection in group names and activity metadata";
    const injected = '<img src=x onerror="window.__inboxInjection=true"><svg onload="window.__inboxInjection=true">';
    const originalGroups = source.listGroups.bind(source);
    source.listGroups = async () => (await originalGroups()).map(group => ({ ...group, groupName: injected }));
    await request("groups/refresh", {});
    await request("groups/save", { groupId: "120363000001@g.us", clientName: injected.slice(0, 100), enabled: true, preserveMonitoring: true });
    source.status.detail = injected;
    const row = store.recentDownloads()[0];
    store.updateDownload(row.messageId, { originalName: injected, error: injected });
    await page.waitForFunction(() => document.querySelector(".group-info h3").textContent.includes("<img"));
    await page.click("#group-picker-button");
    assert.equal(await page.$$eval("#group-options img, #group-options svg, .group-info img, .group-info svg", nodes => nodes.length), 0);
    assert.equal(await page.evaluate(() => window.__inboxInjection === true), false);
    await page.keyboard.press("Escape");
    await page.click('a[href="/activity"].page-link');
    await page.waitForFunction(() => document.getElementById("download-rows").textContent.includes("<img"));
    assert.equal(await page.$$eval("#download-rows img, #download-rows svg", nodes => nodes.length), 0);
    assert.equal(await page.evaluate(() => window.__inboxInjection === true), false);
    await page.click('a[href="/"].page-link');
    await page.waitForSelector(".group-row");
    console.log("SEC-UI-001/002 passed: external labels, filenames and errors remain literal text; no injected elements or script execution.");
  }
  currentCheck = "unlinking fictional group and account";
  source.status = { state: "error", detail: "Fixture browser launch exited with code 0", qrCode: null };
  await page.waitForFunction(() => !document.getElementById("apply-connection-browser").disabled);
  await page.click("#apply-connection-browser");
  await page.waitForFunction(() => document.getElementById("connection-title").textContent === "Connected and listening");
  assert.equal(browserChoiceCalls, 2);
  page.on("dialog", dialog => dialog.accept());
  const groupActionButtons = await page.$$(".group-row:first-child .group-actions button");
  const removeLinkIndex = await page.$$eval(".group-row:first-child .group-actions button",
    buttons => buttons.findIndex(button => button.textContent === "Remove link"));
  await groupActionButtons[removeLinkIndex].click();
  await page.waitForFunction(() => document.querySelectorAll(".group-row").length === 1);
  assert.equal(store.getGroup("120363000001@g.us").linked, 0);
  assert.equal(store.getGroup("120363000001@g.us").enabled, 0);
  for (const entry of remapped.downloads.filter(entry => entry.status === "saved"))
    assert.ok(fs.existsSync(path.join(entry.destinationPath, entry.filePath)));
  await page.click("#unlink-account");
  await page.waitForFunction(() => document.getElementById("connection-detail").textContent.includes("Demo unlinked"));
  await page.click("#connect-button");
  await page.waitForFunction(() => document.getElementById("connection-title").textContent === "Connected and listening");

  const unauthorised = await page.evaluate(
    async () => (await fetch("/api/state")).status,
  );
  assert.equal(unauthorised, 403);
  const unknown = await request("groups/save", {
    groupId: "999999999@g.us",
    clientName: "Unverified group",
    enabled: true,
  });
  assert.equal(unknown.status, 400);
  assert.match(unknown.result.error, /select a group/);
  // Expected failed requests are emitted as console errors, so assess UI errors first.
  assert.deepEqual(
    problems.filter((problem) => !problem.includes("Failed to load resource")),
    [],
  );
  page.removeAllListeners("dialog");
  page.once("dialog", dialog => dialog.dismiss());
  await page.click("#stop-inbox");
  assert.equal(shutdownCalls, 0);
  page.once("dialog", dialog => dialog.accept());
  await page.click("#stop-inbox");
  await page.waitForFunction(() => document.getElementById("feedback").textContent.includes("Inbox is stopping"));
  assert.equal(shutdownCalls, 1);
  assert.equal(await page.$eval("#stop-inbox", button => getComputedStyle(button).cursor), "default");
  await page.evaluate(() => {
    const fetchRequest = window.fetch;
    window.fetch = (route, options) => route.startsWith("/api/state")
      ? Promise.reject(new TypeError("Fixture collector stopped")) : fetchRequest(route, options);
  });
  await page.waitForFunction(() => document.getElementById("stop-inbox").textContent === "Inbox stopped");
  assert.equal(await page.$eval("#connect-button", button => button.hidden), true);
  assert.equal(await page.$eval("#unlink-account", button => button.hidden), true);
  assert.match(await page.$eval("#feedback", message => message.textContent), /^Inbox stopped/);
  console.log("Team controls verified: version, help page, cancelled stop and confirmed stop.");
  console.log(
    "Control panel verified: search/no-match, chosen/remapped folders, explicit historical import, downloads/duplicates, pause/recovery, desktop/mobile layout and API access checks.",
  );
  console.log(`Screenshots: ${outputFolder}`);
} catch (error) {
  if (browser?.process()?.exitCode === 1260) {
    console.error(
      "Browser verification was blocked by Windows policy (exit code 1260). The control panel can still be checked in the regular browser. No policy was changed.",
    );
  } else {
    console.error(`Control panel verification failed while ${currentCheck}: ${error.message}`);
  }
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await recovery.stop();
  await historyImports.stop();
  await downloader.stop();
  await source.stop();
  store.close();
  const relative = path.relative(path.resolve(os.tmpdir()), path.resolve(root));
  if (
    path.isAbsolute(relative) ||
    relative.startsWith("..") ||
    !relative.startsWith("inbox-ui-check-")
  )
    throw new Error("Unexpected UI-test cleanup path.");
  fs.rmSync(root, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 100,
  });
}
