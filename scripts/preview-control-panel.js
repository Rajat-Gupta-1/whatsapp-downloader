import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { projectFolder } from "../src/configuration.js";
import { DownloadStore } from "../src/storage/download-store.js";
import { DemoConnection } from "../src/whatsapp/demo-connection.js";
import { AttachmentDownloader } from "../src/services/attachment-downloader.js";
import { HistoryRecovery } from "../src/services/history-recovery.js";
import { createControlServer } from "../src/server/control-server.js";
import { groupFolderName } from "../src/storage/safe-paths.js";

// Disposable visual QA only; no real account, operator database or session.
const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-preview-"));
const configuration = {
  port: 3212,
  demo: true,
  downloadFolder: path.join(root, "downloads"),
  timeZone: "Asia/Kolkata",
  maximumFileSizeMegabytes: 1,
  maximumDownloadAttempts: 1,
  retryDelaySeconds: 1,
  maximumRecoveryMessages: 200,
  recoveryIntervalSeconds: 300,
};
const store = new DownloadStore(path.join(root, "preview.sqlite"));
const source = new DemoConnection();
const downloader = new AttachmentDownloader({ store, source, configuration });
const recovery = new HistoryRecovery({
  store,
  source,
  downloader,
  configuration,
});
source.on("message", (message) => downloader.receive(message));
await source.connect();
const groups = await source.listGroups();
for (const [index, group] of groups.entries()) {
  const clientName = index === 0 ? "ABC Traders" : "Sunrise Services";
  store.saveGroup(
    {
      ...group,
      clientName,
      folderName: groupFolderName(clientName, group.groupId),
    },
    Date.now() - 60000,
  );
}
source.sendExample(groups[0].groupId, true);
source.sendExample(groups[0].groupId, true);
source.sendExample(groups[1].groupId, true);
while (downloader.running) await downloader.running;
await recovery.run();
const server = createControlServer({
  store,
  source,
  downloader,
  recovery,
  configuration,
  publicFolder: path.join(projectFolder, "public"),
});
server.listen(configuration.port, "127.0.0.1", () =>
  console.log(`Disposable UI preview: http://127.0.0.1:${configuration.port}`),
);
server.on("error", (error) => {
  console.error(error.message);
  void stop();
  process.exitCode = 1;
});
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  server.closeAllConnections();
  server.close();
  await recovery.stop();
  await downloader.stop();
  await source.stop();
  store.close();
  const relative = path.relative(path.resolve(os.tmpdir()), path.resolve(root));
  if (
    path.isAbsolute(relative) ||
    relative.startsWith("..") ||
    !relative.startsWith("inbox-preview-")
  )
    throw new Error("Unexpected preview cleanup path.");
  fs.rmSync(root, {
    recursive: true,
    force: true,
    maxRetries: 3,
    retryDelay: 100,
  });
}
process.on("SIGINT", () => {
  void stop();
});
process.on("SIGTERM", () => {
  void stop();
});
