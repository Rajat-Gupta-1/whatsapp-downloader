import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { performance } from "node:perf_hooks";
import { DownloadStore } from "../src/storage/download-store.js";
import { createControlServer } from "../src/server/control-server.js";
import { projectFolder } from "../src/configuration.js";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-performance-"));
const store = new DownloadStore(path.join(root, "fixture.sqlite"));
const reservation = net.createServer();
await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const server = createControlServer({
  store,
  source: { status: { state: "ready" } },
  downloader: {},
  configuration: {
    port,
    downloadFolder: path.join(root, "downloads"),
    demo: false,
  },
  publicFolder: path.join(projectFolder, "public"),
});
try {
  for (let index = 0; index < 20; index++)
    store.saveGroup({
      groupId: `${100000 + index}@g.us`,
      groupName: `Group ${index}`,
      clientName: `Client ${index}`,
      folderName: `Client__${index}`,
    });
  store.database.exec("BEGIN");
  for (let index = 0; index < 1000; index++)
    store.addMessage({
      messageId: `sample-${index}`,
      groupId: `${100000 + (index % 20)}@g.us`,
      sentAt: 100,
    });
  store.database.exec("COMMIT");
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${port}`;
  const html = await (await fetch(url)).text();
  const token = html.match(/name="inbox-token" content="([a-f0-9]+)"/)[1];
  const request = async () => {
    const response = await fetch(`${url}/api/state`, {
      headers: { "X-Inbox-Token": token },
    });
    if (!response.ok)
      throw new Error(`State returned HTTP ${response.status}.`);
    await response.json();
  };
  await request();
  const durations = [];
  for (let sample = 0; sample < 20; sample++) {
    const started = performance.now();
    await request();
    durations.push(performance.now() - started);
  }
  durations.sort((first, second) => first - second);
  const p95Milliseconds = durations[Math.ceil(durations.length * 0.95) - 1];
  console.log(
    JSON.stringify({
      platform: `${process.platform}/${process.arch}`,
      node: process.version,
      groups: 20,
      records: 1000,
      samples: 20,
      p95Milliseconds: Number(p95Milliseconds.toFixed(2)),
      targetMilliseconds: 500,
      passed: p95Milliseconds < 500,
    }),
  );
  if (p95Milliseconds >= 500) process.exitCode = 1;
} finally {
  server.closeAllConnections();
  if (server.listening) await new Promise((resolve) => server.close(resolve));
  store.close();
  fs.rmSync(root, { recursive: true, force: true });
}
