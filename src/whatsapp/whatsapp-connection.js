import fs from "node:fs";
import path from "node:path";
import { EventEmitter } from "node:events";
import whatsapp from "whatsapp-web.js";
import QRCode from "qrcode";
import { fetchAvailableHistory } from "./available-history.js";
import { discoverGroups } from "./group-discovery.js";
import { prepareAttachmentMessage } from "./message-media.js";
import { recoverPrivateBrowser } from "./private-browser-recovery.js";

export function findBrowser(configuredPath = "") {
  const candidates = configuredPath
    ? [configuredPath]
    : [
        process.env.WHATSAPP_BROWSER_PATH,
        process.env["PROGRAMFILES(X86)"] &&
          path.join(
            process.env["PROGRAMFILES(X86)"],
            "Microsoft/Edge/Application/msedge.exe",
          ),
        process.env.PROGRAMFILES &&
          path.join(
            process.env.PROGRAMFILES,
            "Microsoft/Edge/Application/msedge.exe",
          ),
        process.env.PROGRAMFILES &&
          path.join(
            process.env.PROGRAMFILES,
            "Google/Chrome/Application/chrome.exe",
          ),
        process.env.LOCALAPPDATA &&
          path.join(process.env.LOCALAPPDATA, "Microsoft/Edge/Application/msedge.exe"),
        process.env["PROGRAMFILES(X86)"] &&
          path.join(process.env["PROGRAMFILES(X86)"], "Google/Chrome/Application/chrome.exe"),
        process.env.LOCALAPPDATA &&
          path.join(
            process.env.LOCALAPPDATA,
            "Google/Chrome/Application/chrome.exe",
          ),
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      ];
  const executable = candidates.find(
    (candidate) => candidate && fs.existsSync(candidate),
  );
  if (!executable)
    throw new Error(
      "Chrome or Edge was not found. Set browserExecutable in config.json to its executable path.",
    );
  return executable;
}

export async function settleWithin(task, milliseconds) {
  let timer;
  try { return await Promise.race([Promise.resolve(task), new Promise(resolve => { timer = setTimeout(resolve, milliseconds); })]); }
  finally { clearTimeout(timer); }
}

const clientClosures = new WeakMap();
async function closeClient(client, milliseconds = 3000) {
  if (!client) return;
  const browser = client.pupBrowser;
  const previous = clientClosures.get(client);
  if (previous && previous.browser === browser) return previous.task;
  const task = closeOwnedClient(client, milliseconds);
  clientClosures.set(client, { browser, task });
  return task;
}
async function closeOwnedClient(client, milliseconds) {
  // This library version checks Browser.isConnected(), which Puppeteer 25
  // no longer exposes. Close explicitly before releasing authentication state.
  await settleWithin(Promise.resolve().then(() => client.pupBrowser?.close()).catch(() => {}), milliseconds);
  const process = client.pupBrowser?.process?.();
  if (process && process.exitCode === null && !process.killed) {
    // Only the exact ChildProcess returned by our own Puppeteer launch.
    try { process.kill(); } catch {}
    await settleWithin(new Promise(resolve => process.once("exit", resolve)), milliseconds);
  }
  await settleWithin(Promise.resolve().then(() => client.destroy?.()).catch(() => {}), milliseconds);
}

export function browserRuntimeOptions(configuration) {
  return {
    // WhatsApp's default cache is relative to the executable's working folder.
    // Program Files is read-only for normal operators; keep all cache writes private.
    webVersionCache: { type: "local", path: path.join(configuration.stateFolder, "web-cache") },
    puppeteer: {
      headless: true,
      timeout: 120000,
      protocolTimeout: 120000,
      executablePath: findBrowser(configuration.browserExecutable),
      args: ["--disable-gpu"],
    },
  };
}

export class WhatsAppConnection extends EventEmitter {
  constructor(configuration, { createClient = options => new whatsapp.Client(options), recoverBrowser = recoverPrivateBrowser, closeTimeoutMilliseconds = 3000 } = {}) {
    super();
    this.configuration = configuration;
    Object.assign(this, { createClient, recoverBrowser, closeTimeoutMilliseconds });
    this.launchController = null;
    this.status = {
      state: "disconnected",
      detail: "Connect WhatsApp to begin.",
      qrCode: null,
    };
    this.client = null;
    this.closed = false;
    this.reconnectTimer = null;
    this.connectionTask = null;
    this.unlinking = false;
    this.sessionVersion = 0;
    this.historyScanTask = Promise.resolve();
  }

  isReady() {
    return this.status.state === "ready";
  }
  setStatus(state, detail, qrCode = null) {
    if (this.status.state !== state && (state === "ready" || this.status.state === "ready"))
      this.sessionVersion++;
    this.status = { state, detail, qrCode };
    this.emit("status", this.status);
  }

  async connect() {
    if (this.closed || this.unlinking || this.isReady() || this.connectionTask) return;
    clearTimeout(this.reconnectTimer);
    this.launchController = new AbortController();
    this.setStatus(
      "connecting",
      "Starting a separate, saved WhatsApp Web session…",
    );
    this.connectionTask = this.initializeClient()
      .catch(async (error) => {
        const browserProcess = this.client?.pupBrowser?.process?.();
        if (browserProcess && browserProcess.exitCode === null) {
          // The browser socket may close just before Windows reports its exit code.
          await new Promise((resolve) => {
            const timer = setTimeout(resolve, 300);
            browserProcess.once("exit", () => {
              clearTimeout(timer);
              resolve();
            });
          });
        }
        const detail = this.describeFailure(error);
        this.launchController?.abort();
        const failedClient = this.client; this.client = null;
        await closeClient(failedClient, this.closeTimeoutMilliseconds);
        if (!this.closed) this.setStatus("error", detail);
      })
      .finally(() => {
        this.connectionTask = null;
      });
    return this.connectionTask;
  }

  describeFailure(error) {
    const exitCode = this.client?.pupBrowser?.process?.()?.exitCode;
    if (exitCode === 1260) {
      return "Windows blocked the WhatsApp browser (exit code 1260). Try launching Start Inbox.cmd directly. If the restriction persists, your administrator must allow the browser to run. No security settings were changed.";
    }
    if (/already running|userDataDir|ProcessSingleton|saved WhatsApp login/.test(String(error?.message ?? error)))
      return "The saved WhatsApp login is in use by another downloader browser. Stop the other copy and retry. If it was closed incorrectly, restart Windows once; your saved files and login do not need to be deleted.";
    return `WhatsApp could not connect: ${String(error?.message ?? error)}. Check your connection and browser, then click Connect WhatsApp to retry.`;
  }

  async initializeClient() {
    const previousClient = this.client;
    this.client = null;
    await closeClient(previousClient, this.closeTimeoutMilliseconds);
    if (this.closed) return;
    await this.recoverBrowser(this.configuration, this.launchController.signal);
    if (this.closed || this.launchController.signal.aborted) return;
    const { LocalAuth } = whatsapp;
    const client = this.createClient({
      authStrategy: new LocalAuth({
        dataPath: path.join(this.configuration.stateFolder, "session"),
      }),
      deviceName: "Whatsapp downloader",
      authTimeoutMs: 120000,
      ...browserRuntimeOptions(this.configuration),
    });
    client.options.puppeteer.signal = this.launchController.signal;
    this.client = client;
    client.on("qr", (code) => {
      QRCode.toDataURL(code, { margin: 2, width: 280 })
        .then((image) => {
          if (!this.closed && !this.unlinking && this.client === client && !this.isReady())
            this.setStatus(
              "qr",
              "Scan using WhatsApp → Linked devices → Link a device.",
              image,
            );
        })
        .catch((error) => {
          if (!this.closed && !this.unlinking && this.client === client)
            this.setStatus("error", error.message);
        });
    });
    client.on("authenticated", () => {
      if (!this.closed && !this.unlinking && this.client === client)
        this.setStatus("syncing", "Linked successfully. WhatsApp is syncing…");
    });
    client.on("ready", () => {
      if (this.closed || this.unlinking || this.client !== client) return;
      this.setStatus(
        "ready",
        "Connected. Enabled client groups are being monitored.",
      );
      this.emit("ready");
    });
    const receive = (message) => {
      if (!this.isReady() || this.unlinking || this.client !== client) return;
      try {
        this.emit("message", prepareAttachmentMessage(message));
      } catch {
        console.error(
          "A WhatsApp attachment identity could not be validated. Check available-history results before relying on collection.",
        );
      }
    };
    // message_create includes files sent by the account owner; media_uploaded
    // catches their attachments once the upload is actually available.
    client.on("message_create", receive);
    client.on("media_uploaded", receive);
    client.on("auth_failure", (detail) => {
      if (!this.closed && !this.unlinking && this.client === client)
        this.setStatus("error", `WhatsApp linking failed: ${detail}`);
    });
    client.on("disconnected", (reason) => {
      if (this.closed || this.unlinking || this.client !== client) return;
      this.setStatus(
        "disconnected",
        `WhatsApp disconnected (${reason}). Reconnecting shortly…`,
      );
      this.reconnectTimer = setTimeout(() => {
        void this.connect();
      }, 15000);
    });
    await client.initialize();
    client.pupBrowser?.on("disconnected", () => {
      if (!this.closed && !this.unlinking && this.client === client) {
        this.setStatus(
          "error",
          this.describeFailure(
            new Error("The WhatsApp browser closed unexpectedly"),
          ),
        );
      }
    });
  }

  async listGroups() {
    if (!this.isReady())
      throw new Error("Connect WhatsApp before refreshing groups.");
    return discoverGroups(this.client.pupPage);
  }

  async getMessage(messageId) {
    if (!this.isReady()) throw new Error("WhatsApp is disconnected.");
    const message = await this.client.getMessageById(messageId);
    try { return prepareAttachmentMessage(message); }
    catch { throw Object.assign(new Error("Attachment identity could not be validated. Download blocked."), { code: "ATTACHMENT_IDENTITY_INVALID" }); }
  }

  fetchHistory(groupId, options) {
    const request = this.historyScanTask.then(() => this.readHistory(groupId, options));
    this.historyScanTask = request.catch(() => {});
    return request;
  }

  async readHistory(groupId, options) {
    if (!this.isReady())
      throw new Error("Connect WhatsApp before checking missed files.");
    const client = this.client;
    const sessionVersion = this.sessionVersion;
    const [descriptor] = await discoverGroups(client.pupPage, groupId);
    if (!this.isReady() || this.client !== client || this.sessionVersion !== sessionVersion)
      throw new Error("WhatsApp session changed during history lookup. Retry after reconnecting.");
    if (!descriptor)
      throw new Error("Selected WhatsApp group is not available in this session.");
    // Retain the public bounded fetchMessages API without calling the broken
    // getChatById serializer. Only the selected exact group ID is looked up.
    const chat = new whatsapp.GroupChat(client, {
      id: { _serialized: descriptor.groupId },
      formattedTitle: descriptor.groupName,
      isGroup: true,
    });
    const result = await fetchAvailableHistory(
      {
        isGroup: chat.isGroup,
        id: chat.id,
        fetchMessages: async (request) =>
          (await chat.fetchMessages(request)).map(prepareAttachmentMessage),
      },
      { ...options, groupId },
    );
    if (!this.isReady() || this.client !== client || this.sessionVersion !== sessionVersion)
      throw new Error("WhatsApp session changed during history scan. Coverage was not advanced.");
    return result;
  }

  async unlink() {
    if (!this.isReady() || this.unlinking || this.connectionTask)
      throw new Error("Connect WhatsApp and wait until ready before unlinking this computer.");
    const client = this.client;
    const expectedProfile = path.resolve(this.configuration.stateFolder, "session", "session");
    const actualProfile = client.authStrategy?.userDataDir;
    if (!actualProfile || path.resolve(actualProfile) !== expectedProfile ||
        fs.lstatSync(actualProfile).isSymbolicLink())
      throw new Error("The linked profile location could not be verified. No session was removed.");
    let ancestor = path.resolve(actualProfile);
    while (path.dirname(ancestor) !== ancestor) {
      if (fs.lstatSync(ancestor).isSymbolicLink()) throw new Error("Linked profile contains a link. No session was removed.");
      ancestor = path.dirname(ancestor);
    }
    this.unlinking = true;
    clearTimeout(this.reconnectTimer);
    this.setStatus("unlinking", "Unlinking this computer from WhatsApp…");
    try {
      // Same remote logout step as the library, followed by our Puppeteer-25
      // compatible close. No vendor/prototype changes or arbitrary deletion.
      await client.pupPage.evaluate(() => window.require("WAWebSocketModel").Socket.logout());
      this.client = null;
      await closeClient(client);
      await client.authStrategy.logout();
      this.setStatus("disconnected", "WhatsApp unlinked. Saved files and group records were retained. Connect to link again.");
    } catch (error) {
      this.setStatus("error", "Unlink could not finish. Check WhatsApp Linked devices, then reconnect if needed.");
      throw new Error("Could not finish unlinking. Saved files were retained. " + error.message);
    } finally { this.unlinking = false; }
  }

  async stop() {
    this.closed = true;
    clearTimeout(this.reconnectTimer);
    this.setStatus("disconnected", "Inbox stopped.");
    this.launchController?.abort();
    await closeClient(this.client, this.closeTimeoutMilliseconds);
    await settleWithin(Promise.resolve(this.connectionTask).catch(() => {}), this.closeTimeoutMilliseconds);
    // A late initialization may have assigned its browser while Stop was waiting.
    await closeClient(this.client, this.closeTimeoutMilliseconds);
    this.client = null;
  }
}
