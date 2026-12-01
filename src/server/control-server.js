import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { execFile } from "node:child_process";
import {
  groupFolderName,
  ensureSafeDirectory,
  validateGroupId,
} from "../storage/safe-paths.js";
import { groupDestination, inspectFolder, validateGroupDestination } from "../storage/group-folders.js";
import { chooseClientFolder } from "./folder-chooser.js";
import { suggestedClientFolder } from "./default-client-folders.js";
import { localCalendarDate, maximumImportDays } from "../services/import-date-range.js";
import { ConnectionBrowser } from "./connection-browser.js";

async function readJson(request) {
  if (String(request.headers["content-type"] || "").split(";")[0].trim().toLowerCase() !== "application/json")
    throw new Error("Send an application/json request object.");
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += Buffer.byteLength(chunk);
    if (bytes > 16384)
      throw new Error("Request is too large.");
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); }
  catch { throw new Error("Malformed JSON request."); }
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new Error("The request must be a JSON object.");
  return body;
}

export function createControlServer({
  store,
  source,
  downloader,
  recovery,
  historyImports,
  folderChooser,
  configuration,
  publicFolder,
  shutdown,
  automaticConnection,
  windowsStartup,
  connectionBrowser,
  diagnostics,
}) {
  const applicationVersion = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version;
  const selectFolder = folderChooser || (() => chooseClientFolder(configuration));
  const browserSelection = connectionBrowser || new ConnectionBrowser({ configuration, source });
  const accessToken = randomBytes(32).toString("hex");
  let discoveredGroups = [];
  let choosingFolder = false;
  const expectedHost = `127.0.0.1:${configuration.port}`;
  const expectedOrigin = `http://${expectedHost}`;

  return http.createServer(async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    const json = (status, value) => {
      response.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
      });
      response.end(JSON.stringify(value));
    };
    try {
      if (
        request.headers.host !== expectedHost ||
        (request.headers.origin && request.headers.origin !== expectedOrigin)
      ) {
        return json(403, {
          error: "Only the local control panel can access this service.",
        });
      }
      const url = new URL(request.url, expectedOrigin);
      if (configuration.standalonePilot) response.setHeader("X-Inbox-Edition", "standalone-pilot");
      if (!url.pathname.startsWith("/api/")) {
        const assets = {
          "/": ["index.html", "text/html"],
          "/activity": ["activity.html", "text/html"],
          "/activity.js": ["activity.js", "text/javascript"],
          "/styles.css": ["styles.css", "text/css"],
          "/app.js": ["app.js", "text/javascript"],
          "/control-panel.js": ["control-panel.js", "text/javascript"],
          "/logo.svg": ["logo.svg", "image/svg+xml"],
          "/team-guide": ["team-guide.html", "text/html"],
          "/date-range-calendar.js": ["date-range-calendar.js", "text/javascript"],
          "/searchable-group-picker.js": ["searchable-group-picker.js", "text/javascript"],
        };
        const asset = assets[url.pathname];
        if (request.method !== "GET" || !asset)
          return json(404, { error: "Page not found." });
        let content = fs.readFileSync(
          path.join(publicFolder, asset[0]),
          "utf8",
        );
        if (asset[1] === "text/html")
          content = content.replace("{{ACCESS_TOKEN}}", accessToken);
        response.writeHead(200, {
          "Content-Type": `${asset[1]}; charset=utf-8`,
        });
        return response.end(content);
      }
      const suppliedToken = String(request.headers["x-inbox-token"] || "");
      if (
        !/^[a-f0-9]{64}$/.test(suppliedToken) ||
        !timingSafeEqual(Buffer.from(suppliedToken), Buffer.from(accessToken))
      ) {
        return json(403, {
          error: "Refresh the control panel to reconnect securely.",
        });
      }
      if (request.method === "GET" && url.pathname === "/api/state") {
        const groups = store.listGroups().map((group) => ({ ...group,
          blockedSenders: store.blockedSenderNumbers(group.groupId),
          destinationPath: groupDestination(group, configuration) }));
        const destinations = new Map(groups.map((group) => [group.groupId, group.destinationPath]));
        return json(200, {
          connection: source.status,
          diagnostics: diagnostics?.status() || null,
          connectionBrowser: browserSelection.state(),
          applicationVersion: configuration.standalonePilot ? applicationVersion + " · Desktop" : applicationVersion,
          canStop: typeof shutdown === "function",
          windowsStartup: windowsStartup?.status || { available: false, enabled: false, registered: false,
            detail: "Automatic Windows startup is available in the installed normal app." },
          demo: configuration.demo,
          downloadFolder: configuration.downloadFolder,
          suggestedClientFolderRoot: configuration.suggestedClientFolderRoot || null,
          groups,
          availableGroups: discoveredGroups,
          summary: store.summary(),
          downloads: (url.searchParams.get("view") === "overview" ? [] : store.recentDownloads(100, url.searchParams.get("status"))).map((entry) => ({ ...entry,
            destinationPath: entry.destinationPath || destinations.get(entry.groupId) })),
          recovery: store.recoveryStates(),
          recoveryRunning: Boolean(recovery?.running),
          historyImports: store.historyImports(),
          historyImportAvailable: Boolean(historyImports),
          timeZone: configuration.timeZone,
          historyImportLimit: configuration.maximumHistoryImportMessages ?? 10000,
          historyMaximumDays: maximumImportDays,
          historyToday: localCalendarDate(Math.floor(Date.now() / 1000), configuration.timeZone || "UTC"),
        });
      }
      if (request.method !== "POST")
        return json(404, { error: "Action not found." });
      const body = await readJson(request);
      if (url.pathname === "/api/diagnostics/send") {
        if (!diagnostics) throw new Error("Diagnostics are unavailable in this process.");
        diagnostics.sync();
        return json(202, { ok: true });
      }
      if (url.pathname === "/api/groups/blocked-senders") {
        store.setBlockedSenderNumbers(validateGroupId(body.groupId), body.numbers);
        return json(200, { ok: true });
      }
      if (url.pathname === "/api/app/browser") {
        browserSelection.select(body.browser);
        // Selection is permitted only before a connection attempt starts.
        // Changing this one setting never logs out or removes a saved profile.
        void (automaticConnection ? automaticConnection.resume() : source.connect())
          .catch(error => console.error("Browser connection could not finish:", error.message));
        return json(202, { ok: true });
      }
      if (url.pathname === "/api/app/startup") {
        if (!windowsStartup) throw new Error("Windows startup is unavailable in this panel.");
        if (typeof body.enabled !== "boolean") throw new Error("Choose true or false for automatic startup.");
        await windowsStartup.setEnabled(body.enabled);
        return json(200, { ok: true });
      }
      if (url.pathname === "/api/app/stop") {
        if (body.confirm !== true) throw new Error("Confirm stopping automatic collection on this computer.");
        if (typeof shutdown !== "function") throw new Error("Stopping is unavailable in this test panel.");
        json(202, { ok: true });
        setImmediate(() => void shutdown());
        return;
      }
      if (url.pathname === "/api/folders/suggest") {
        return json(200, { folderPath: suggestedClientFolder(configuration, body.clientName) });
      }
      if (url.pathname === "/api/folders/choose") {
        if (choosingFolder) throw new Error("A folder picker is already open. Finish or cancel it first.");
        choosingFolder = true;
        try { return json(200, { folderPath: await selectFolder() }); }
        finally { choosingFolder = false; }
      }
      if (url.pathname === "/api/account/unlink") {
        if (body.confirm !== true) throw new Error("Confirm unlinking this computer from WhatsApp.");
        automaticConnection?.suspend();
        await source.unlink(); downloader.messageCache?.clear(); discoveredGroups = [];
        return json(200, { ok: true });
      }
      if (url.pathname === "/api/groups/unlink") {
        if (body.confirm !== true) throw new Error("Confirm removing this group link.");
        const group = store.getGroup(validateGroupId(body.groupId));
        if (!group?.linked) throw new Error("Select a linked group.");
        const destinationPath = groupDestination(group, configuration);
        store.saveGroup({ ...group, enabled: false, linked: false, destinationPath, legacyDestinationPath: destinationPath });
        return json(200, { ok: true });
      }
      if (url.pathname === "/api/connect") {
        diagnostics?.record("connect_requested", { state: source.status.state, trigger: "manual" });
        void (automaticConnection ? automaticConnection.resume() : source.connect())
          .catch((error) => console.error("Connection error:", error.message));
        return json(202, { ok: true });
      }
      if (url.pathname === "/api/groups/refresh") {
        discoveredGroups = await source.listGroups();
        return json(200, { groups: discoveredGroups });
      }
      if (url.pathname === "/api/groups/save") {
        const groupId = validateGroupId(body.groupId);
        const existing = store.getGroup(groupId);
        const knownGroup = discoveredGroups.find(
          (group) => group.groupId === groupId,
        );
        if (!existing && !knownGroup)
          throw new Error(
            "Refresh groups and select a group from your WhatsApp account.",
          );
        if (
          typeof body.clientName !== "string" ||
          !body.clientName.trim() ||
          body.clientName.length > 100
        ) {
          throw new Error("Enter a client name between 1 and 100 characters.");
        }
        if (typeof body.enabled !== "boolean")
          throw new Error("Choose whether this group should be monitored.");
        for (const field of ["preserveMonitoring", "useSuggestedFolder"])
          if (body[field] !== undefined && typeof body[field] !== "boolean")
            throw new Error(`${field} must be true or false.`);
        const clientName = body.clientName.trim();
        const folderName =
          existing?.folderName ?? groupFolderName(clientName, groupId);
        if (!existing && !body.folderPath)
          throw new Error("Choose an existing destination folder for this group.");
        let requestedFolder = body.folderPath;
        if (body.useSuggestedFolder === true) {
          const suggested = suggestedClientFolder(configuration, clientName);
          if (path.resolve(requestedFolder || "") !== path.resolve(suggested))
            throw new Error("The suggested folder changed. Review the destination and save again.");
          validateGroupDestination(suggested, groupId, store, configuration, publicFolder, { mustExist: false });
          inspectFolder(configuration.suggestedClientFolderRoot);
          requestedFolder = ensureSafeDirectory(configuration.suggestedClientFolderRoot, path.basename(suggested));
        }
        const destinationPath = requestedFolder
          ? validateGroupDestination(requestedFolder, groupId, store, configuration, publicFolder)
          : existing.destinationPath ?? undefined;
        store.saveGroup({
          groupId,
          groupName: knownGroup?.groupName ?? existing.groupName,
          clientName,
          folderName,
          enabled: body.preserveMonitoring && existing?.linked ? Boolean(existing.enabled) : body.enabled,
          destinationPath,
          legacyDestinationPath: existing ? groupDestination(existing, configuration) : undefined,
        });
        void downloader.kick();
        void recovery?.run();
        void historyImports?.run();
        return json(200, { ok: true });
      }
      if (url.pathname === "/api/downloads/retry") {
        store.retryFailed(String(body.messageId));
        void downloader.kick();
        return json(200, { ok: true });
      }
      if (url.pathname === "/api/recovery/run") {
        if (!source.isReady() || !recovery)
          throw new Error("Connect WhatsApp before checking missed files.");
        void recovery.run();
        return json(202, { ok: true });
      }
      if (url.pathname === "/api/history/import") {
        if (!historyImports) throw new Error("Historical imports are unavailable in this process.");
        const job = historyImports.request(validateGroupId(body.groupId), body.startDate, body.endDate);
        return json(202, { importId: job.importId });
      }
      if (url.pathname === "/api/history/retry" || url.pathname === "/api/history/cancel") {
        if (!historyImports || typeof body.importId !== "string") throw new Error("Select an import job.");
        if (url.pathname.endsWith("retry")) historyImports.retry(body.importId);
        else historyImports.cancel(body.importId);
        return json(200, { ok: true });
      }
      if (url.pathname === "/api/folder/open") {
        if (process.platform !== "win32")
          throw new Error(
            "Use the folder path shown in the control panel on this operating system.",
          );
        const group = store.getGroup(validateGroupId(body.groupId));
        if (!group) throw new Error("This client group is not configured.");
        const folder = inspectFolder(groupDestination(group, configuration));
        execFile("explorer.exe", [folder], (error) => {
          if (error && error.code !== 1)
            console.error("Could not open folder:", error.message);
        });
        return json(200, { ok: true });
      }
      if (configuration.demo && url.pathname === "/api/demo/send") {
        const groupId = validateGroupId(body.groupId);
        if (!store.getGroup(groupId)?.enabled)
          throw new Error("Enable the sample group first.");
        source.sendExample(groupId, Boolean(body.sameContent));
        return json(200, { ok: true });
      }
      return json(404, { error: "Action not found." });
    } catch (error) {
      if (!response.headersSent)
        json(400, { error: String(error.message ?? error) });
      else response.end();
    }
  });
}
