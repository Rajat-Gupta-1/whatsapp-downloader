import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { WhatsAppConnection } from "../src/whatsapp/whatsapp-connection.js";

// Isolated smoke check only. Never links an account or prints the QR credential.
const temporaryFolder = fs.mkdtempSync(
  path.join(os.tmpdir(), "inbox-link-check-"),
);
const source = new WhatsAppConnection({
  stateFolder: temporaryFolder,
  browserExecutable: "",
});
let timer;
try {
  const result = new Promise((resolve) => {
    timer = setTimeout(
      () =>
        resolve({
          state: "timeout",
          detail: "WhatsApp linking screen did not load in 45 seconds.",
        }),
      45000,
    );
    source.on("status", (status) => {
      if (["qr", "error"].includes(status.state))
        resolve({ state: status.state, detail: status.detail });
    });
  });
  void source.connect();
  const status = await result;
  console.log(JSON.stringify(status));
  if (status.state !== "qr") process.exitCode = 1;
} finally {
  clearTimeout(timer);
  await source.stop();
  const relativeTemporaryPath = path.relative(
    path.resolve(os.tmpdir()),
    path.resolve(temporaryFolder),
  );
  if (
    path.isAbsolute(relativeTemporaryPath) ||
    relativeTemporaryPath.startsWith("..") ||
    !relativeTemporaryPath.startsWith("inbox-link-check-")
  ) {
    throw new Error("Refusing to clean an unexpected smoke-test folder.");
  }
  try {
    fs.rmSync(temporaryFolder, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 100,
    });
  } catch (error) {
    console.warn(
      `Smoke-test profile cleanup is pending because Windows still has files open (${error.code}). The temporary profile was retained at ${temporaryFolder}.`,
    );
  }
}
