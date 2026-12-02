import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { DownloadStore } from "../src/storage/download-store.js";
import { AttachmentDownloader, markAsInternetDownload } from "../src/services/attachment-downloader.js";
import { groupFolderName } from "../src/storage/safe-paths.js";

const firstGroupId = "120363111111@g.us";
const secondGroupId = "120363222222@g.us";
const sentAt = Math.floor(Date.now() / 1000);

function makeFixture(context) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "client-inbox-"));
  const databasePath = path.join(folder, "test.sqlite");
  const store = new DownloadStore(databasePath);
  const messages = new Map();
  const source = {
    isReady: () => true,
    getMessage: async (id) => messages.get(id),
  };
  const configuration = {
    downloadFolder: path.join(folder, "downloads"),
    timeZone: "Asia/Kolkata",
    maximumDownloadAttempts: 3,
    retryDelaySeconds: 1,
    maximumFileSizeMegabytes: 1,
  };
  const downloader = new AttachmentDownloader({
    store,
    source,
    configuration,
    wait: async () => {},
    onError: (error) => {
      throw error;
    },
  });
  for (const groupId of [firstGroupId, secondGroupId]) {
    store.saveGroup(
      {
        groupId,
        groupName: "Same group title",
        clientName: "Same client name",
        folderName: groupFolderName("Same client name", groupId),
      },
      (sentAt - 10) * 1000,
    );
  }
  context.after(async () => {
    await downloader.stop();
    store.close();
    fs.rmSync(folder, { recursive: true, force: true });
  });
  function message(
    id,
    {
      groupId = firstGroupId,
      content = "invoice bytes",
      filename = "invoice.pdf",
      timestamp = sentAt,
      fromMe = false,
      download,
    } = {},
  ) {
    const entry = {
      id: { _serialized: id },
      from: fromMe ? "owner@c.us" : groupId,
      to: groupId,
      fromMe,
      timestamp,
      hasMedia: true,
      type: "document",
      downloadMedia:
        download ??
        (async () => ({
          data: Buffer.from(content).toString("base64"),
          filename,
          mimetype: "application/pdf",
        })),
    };
    messages.set(id, entry);
    return entry;
  }
  async function receive(...entries) {
    for (const entry of entries) downloader.receive(entry);
    while (downloader.running) await downloader.running;
  }
  function savedPath(id) {
    const entry = store.getDownload(id);
    return path.join(
      configuration.downloadFolder,
      store.getGroup(entry.groupId).folderName,
      entry.filePath,
    );
  }
  return {
    folder,
    databasePath,
    store,
    source,
    configuration,
    downloader,
    message,
    receive,
    savedPath,
  };
}

test("same file sent to two client groups produces independent physical files", async (context) => {
  const fixture = makeFixture(context);
  await fixture.receive(
    fixture.message("first"),
    fixture.message("second", { groupId: secondGroupId }),
  );
  assert.equal(fixture.store.summary().saved, 2);
  assert.notEqual(fixture.savedPath("first"), fixture.savedPath("second"));
  assert.equal(
    fs.readFileSync(fixture.savedPath("second"), "utf8"),
    "invoice bytes",
  );
});

test("repeated content is skipped only within its own group; repeated events are idempotent", async (context) => {
  const fixture = makeFixture(context);
  const first = fixture.message("original");
  await fixture.receive(
    first,
    first,
    fixture.message("forwarded", { filename: "different-name.xlsx" }),
  );
  assert.equal(fixture.store.summary().saved, 1);
  assert.equal(fixture.store.summary().duplicate, 1);
  assert.equal(fixture.store.recentDownloads().length, 2);
});

test("different content with the same original filename never overwrites", async (context) => {
  const fixture = makeFixture(context);
  await fixture.receive(
    fixture.message("first", { content: "one" }),
    fixture.message("second", { content: "two" }),
  );
  assert.equal(fs.readFileSync(fixture.savedPath("first"), "utf8"), "one");
  assert.equal(fs.readFileSync(fixture.savedPath("second"), "utf8"), "two");
});

test("unmapped groups, direct chats, old messages, and paused groups are ignored", async (context) => {
  const fixture = makeFixture(context);
  const group = fixture.store.getGroup(secondGroupId);
  fixture.store.saveGroup({ ...group, enabled: false });
  await fixture.receive(
    fixture.message("unmapped", { groupId: "999999@g.us" }),
    fixture.message("direct", { groupId: "123456@c.us" }),
    fixture.message("old", { timestamp: sentAt - 30 }),
    fixture.message("paused", { groupId: secondGroupId }),
  );
  assert.equal(fixture.store.recentDownloads().length, 0);
});

test("outgoing attachments use their destination group", async (context) => {
  const fixture = makeFixture(context);
  await fixture.receive(
    fixture.message("own-file", { fromMe: true, groupId: secondGroupId }),
  );
  assert.equal(fixture.store.getDownload("own-file").groupId, secondGroupId);
  assert.equal(fixture.store.getDownload("own-file").status, "saved");
});

test("transient failures retry; permanent failures can be retried manually", async (context) => {
  const fixture = makeFixture(context);
  let attempts = 0;
  await fixture.receive(
    fixture.message("transient", {
      download: async () => {
        if (++attempts < 3) return undefined;
        return {
          data: Buffer.from("recovered").toString("base64"),
          filename: "retry.pdf",
        };
      },
    }),
  );
  assert.equal(fixture.store.getDownload("transient").attempts, 3);
  assert.equal(fixture.store.getDownload("transient").status, "saved");
  await fixture.receive(
    fixture.message("failed", {
      download: async () => {
        throw new Error("network unavailable");
      },
    }),
  );
  assert.equal(fixture.store.getDownload("failed").status, "failed");
  fixture.message("failed", { content: "now available" });
  fixture.store.retryFailed("failed");
  await fixture.downloader.kick();
  assert.equal(fixture.store.getDownload("failed").status, "saved");
});

test("missing duplicate source files are saved again", async (context) => {
  const fixture = makeFixture(context);
  await fixture.receive(fixture.message("original"));
  fs.unlinkSync(fixture.savedPath("original"));
  await fixture.receive(fixture.message("resent"));
  assert.equal(fixture.store.getDownload("resent").status, "saved");
  assert.ok(fs.existsSync(fixture.savedPath("resent")));
});

test("crash after file publication is recovered without writing another file", async (context) => {
  const fixture = makeFixture(context);
  const message = fixture.message("crash-recovery");
  fixture.store.addMessage({
    messageId: message.id._serialized,
    groupId: firstGroupId,
    sentAt,
  });
  const entry = fixture.store.getDownload(message.id._serialized);
  const group = fixture.store.getGroup(firstGroupId);
  const updateDownload = fixture.store.updateDownload.bind(fixture.store);
  fixture.store.updateDownload = (id, changes) => {
    if (changes.status === "saved") throw new Error("simulated process crash");
    return updateDownload(id, changes);
  };
  assert.throws(
    () =>
      fixture.downloader.saveMedia(entry, group, {
        data: Buffer.from("invoice bytes").toString("base64"),
        filename: "invoice.pdf",
      }),
    /simulated process crash/,
  );
  fixture.store.updateDownload = updateDownload;
  const reserved = fixture.store.getDownload(message.id._serialized).filePath;
  assert.match(path.basename(reserved), /^invoice_[A-Z0-9]{5}\.pdf$/);
  assert.equal(fs.existsSync(fixture.savedPath(message.id._serialized)), true);
  const restartedWorker = new AttachmentDownloader({
    store: fixture.store,
    source: fixture.source,
    configuration: fixture.configuration,
    wait: async () => {},
  });
  await restartedWorker.kick();
  await restartedWorker.stop();
  assert.equal(
    fixture.store.getDownload(message.id._serialized).status,
    "saved",
  );
  assert.equal(fixture.store.getDownload(message.id._serialized).filePath, reserved);
  const monthFolder = path.dirname(fixture.savedPath(message.id._serialized));
  assert.equal(fs.readdirSync(monthFolder).length, 1);
});

test("readable filenames preserve original names and extensions and handle short-code collisions", async context => {
  const f = makeFixture(context);
  const codes = ["A7K2P", "A7K2P", "B8L3Q"];
  f.downloader.createFileCode = () => codes.shift();
  await f.receive(f.message("name-first", { filename: "Invoice 123.xlsx", content: "first" }));
  await f.receive(f.message("name-second", { filename: "Invoice 123.xlsx", content: "second" }));
  assert.equal(path.basename(f.savedPath("name-first")), "Invoice 123_A7K2P.xlsx");
  assert.equal(path.basename(f.savedPath("name-second")), "Invoice 123_B8L3Q.xlsx");
  assert.equal(fs.readFileSync(f.savedPath("name-first"), "utf8"), "first");
  assert.equal(fs.readFileSync(f.savedPath("name-second"), "utf8"), "second");
  assert.equal(f.store.getDownload("name-first").originalName, "Invoice 123.xlsx");
});

test("pending records recover an old-format crash publication without creating a short-name copy", async context => {
  const f = makeFixture(context);
  const id = "old-publication";
  f.message(id);
  f.store.addMessage({ messageId: id, groupId: firstGroupId, sentAt, relativeFolder: "" });
  const group = f.store.getGroup(firstGroupId);
  const folder = path.join(f.configuration.downloadFolder, group.folderName);
  fs.mkdirSync(folder, { recursive: true });
  const legacy = sentAt + "_" + createHash("sha256").update(id).digest("hex") + "_invoice.pdf";
  fs.writeFileSync(path.join(folder, legacy), "invoice bytes");
  await f.downloader.kick();
  assert.equal(f.store.getDownload(id).filePath, legacy);
  assert.equal(fs.readdirSync(folder).length, 1);
});

test("a conflicting reserved filename is never overwritten on restart", async context => {
  const f = makeFixture(context);
  f.message("reserved-conflict");
  const group = f.store.getGroup(firstGroupId);
  const folder = path.join(f.configuration.downloadFolder, group.folderName);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "invoice_A7K2P.pdf"), "unrelated");
  f.store.addMessage({ messageId: "reserved-conflict", groupId: firstGroupId, sentAt, relativeFolder: "" });
  f.store.updateDownload("reserved-conflict", { filePath: "invoice_A7K2P.pdf" });
  await f.downloader.kick();
  assert.equal(f.store.getDownload("reserved-conflict").status, "failed");
  assert.equal(fs.readFileSync(path.join(folder, "invoice_A7K2P.pdf"), "utf8"), "unrelated");
});

test("recovered messages are blocked if WhatsApp returns a different group identity", async (context) => {
  const fixture = makeFixture(context);
  fixture.store.addMessage({
    messageId: "wrong-group",
    groupId: firstGroupId,
    sentAt,
  });
  fixture.message("wrong-group", { groupId: secondGroupId });
  await fixture.downloader.kick();
  assert.equal(fixture.store.getDownload("wrong-group").status, "failed");
  assert.match(fixture.store.getDownload("wrong-group").error, /identity/);
});

test("oversized files fail without being published", async (context) => {
  const fixture = makeFixture(context);
  await fixture.receive(
    fixture.message("too-big", { content: "x".repeat(1024 * 1024 + 1) }),
  );
  assert.equal(fixture.store.getDownload("too-big").status, "failed");
  assert.match(fixture.store.getDownload("too-big").error, /file limit/);
});

test("renaming a group or client keeps its original folder and monitoring start time", (context) => {
  const fixture = makeFixture(context);
  const before = fixture.store.getGroup(firstGroupId);
  const after = fixture.store.saveGroup({
    ...before,
    groupName: "New title",
    clientName: "New client label",
    folderName: "different-folder",
    enabled: true,
  });
  assert.equal(before.folderName, after.folderName);
  assert.equal(before.enabledAt, after.enabledAt);
});

test("a group paused during a download cannot publish that attachment", async (context) => {
  const fixture = makeFixture(context);
  await fixture.receive(
    fixture.message("pause-mid-download", {
      download: async () => {
        fixture.store.saveGroup({
          ...fixture.store.getGroup(firstGroupId),
          enabled: false,
        });
        return {
          data: Buffer.from("invoice").toString("base64"),
          filename: "invoice.pdf",
        };
      },
    }),
  );
  assert.equal(
    fixture.store.getDownload("pause-mid-download").status,
    "pending",
  );
  fixture.message("pause-mid-download", { content: "invoice" });
  fixture.store.saveGroup(
    { ...fixture.store.getGroup(firstGroupId), enabled: true },
    Date.now() + 10000,
  );
  await fixture.downloader.kick();
  assert.equal(fixture.store.getDownload("pause-mid-download").status, "saved");
});

test("recovery can accept a message from an earlier enabled period but not from the pause", async (context) => {
  const fixture = makeFixture(context);
  const group = fixture.store.getGroup(firstGroupId);
  fixture.store.saveGroup({ ...group, enabled: false }, sentAt * 1000);
  fixture.store.saveGroup({ ...group, enabled: true }, (sentAt + 10) * 1000);
  await fixture.receive(
    fixture.message("earlier-enabled", { timestamp: sentAt - 5 }),
    fixture.message("during-pause", { timestamp: sentAt + 5 }),
  );
  assert.equal(fixture.store.getDownload("earlier-enabled").status, "saved");
  assert.equal(fixture.store.getDownload("during-pause"), undefined);
});

test("saved attachments carry the Windows internet-zone marker without changing their bytes", { skip: process.platform !== "win32" }, async (context) => {
  const fixture = makeFixture(context);
  await fixture.receive(fixture.message("marked", { content: "invoice bytes", filename: "invoice.xlsm" }));
  const saved = fixture.savedPath("marked");
  assert.equal(fixture.store.getDownload("marked").status, "saved");
  assert.equal(fs.readFileSync(saved, "utf8"), "invoice bytes");
  const marker = fs.readFileSync(`${saved}:Zone.Identifier`, "utf8");
  assert.match(marker, /^\[ZoneTransfer\]\r\nZoneId=3\r\n$/);
  // Only the zone is recorded: no URLs or message details.
  assert.doesNotMatch(marker, /Url|@g\.us|marked/);
  assert.deepEqual(fs.readdirSync(path.dirname(saved)).filter((name) => name.startsWith(".incoming-")), []);
  await fixture.receive(fixture.message("again", { content: "invoice bytes", filename: "invoice.xlsm" }));
  assert.equal(fixture.store.getDownload("again").status, "duplicate");
});

test("internet-zone marking is Windows-only and never blocks publication when unsupported", () => {
  assert.equal(markAsInternetDownload("/tmp/unused", "linux"), false);
  const missing = path.join(os.tmpdir(), `missing-folder-${process.pid}`, "file.pdf");
  assert.equal(markAsInternetDownload(missing, "win32"), false);
  assert.equal(fs.existsSync(path.dirname(missing)), false);
});
