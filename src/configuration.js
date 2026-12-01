import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { userDownloadsFolder } from "./server/default-client-folders.js";
import { pilotPort } from "./standalone-pilot.js";
import { inspectFolder } from "./storage/group-folders.js";
import { officeLogFolder } from "./diagnostics/diagnostic-log.js";

export const projectFolder = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

export function readConfiguration({
  demo = false,
  root = projectFolder,
  dataRoot = root,
  userDownloads,
  standalonePilot = false,
} = {}) {
  dataRoot = path.resolve(dataRoot);
  const configurationPath = path.join(dataRoot, "config.json");
  if (path.resolve(root) !== dataRoot) {
    fs.mkdirSync(dataRoot, { recursive: true });
    try {
      fs.copyFileSync(
        path.join(root, "config/default-settings.json"),
        configurationPath,
        fs.constants.COPYFILE_EXCL,
      );
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }
  if (standalonePilot) {
    for (const name of [".local", "downloads"]) inspectFolder(path.join(dataRoot, name), { mustExist: false });
    const entry = fs.lstatSync(configurationPath);
    if (!entry.isFile() || entry.isSymbolicLink()) throw new Error("Invalid desktop settings file.");
  }
  const configuredSettings = JSON.parse(
    fs.readFileSync(configurationPath, "utf8"),
  );
  const settings = {
    recoveryIntervalSeconds: 300,
    maximumRecoveryMessages: 2000,
    maximumHistoryImportMessages: 10000,
    suggestClientFolders: path.resolve(root) !== dataRoot,
    automaticRetryDelayMinutes: 5,
    maximumAutomaticRetryCycles: 8,
    whatsappWebVersion: null,
    diagnosticsSharedFolder: !demo && standalonePilot ? officeLogFolder : "",
    ...configuredSettings,
    ...(standalonePilot ? { port: pilotPort, downloadFolder: "downloads", suggestClientFolders: true } : {}),
  };
  if (typeof settings.suggestClientFolders !== "boolean")
    throw new Error("config.json: suggestClientFolders must be true or false.");
  if (settings.whatsappWebVersion !== null && (!Array.isArray(settings.whatsappWebVersion) ||
      settings.whatsappWebVersion.length !== 3 || settings.whatsappWebVersion[0] !== 2 ||
      settings.whatsappWebVersion[1] !== 3000 || !Number.isSafeInteger(settings.whatsappWebVersion[2]) ||
      settings.whatsappWebVersion[2] <= 0 || settings.whatsappWebVersion[2] > 9999999999))
    throw new Error("config.json: whatsappWebVersion must be null or a supported [2, 3000, revision] version.");
  if (typeof settings.diagnosticsSharedFolder !== "string" ||
      (settings.diagnosticsSharedFolder && !path.isAbsolute(settings.diagnosticsSharedFolder)))
    throw new Error("config.json: diagnosticsSharedFolder must be an absolute folder or empty to disable sharing.");
  for (const [name, minimum, maximum] of [
    ["port", 1024, 65535],
    ["maximumDownloadAttempts", 1, 10],
    ["retryDelaySeconds", 1, 300],
    ["maximumFileSizeMegabytes", 1, 2048],
    ["recoveryIntervalSeconds", 30, 86400],
    ["maximumRecoveryMessages", 100, 20000],
    ["maximumHistoryImportMessages", 100, 20000],
    ["automaticRetryDelayMinutes", 1, 360],
    ["maximumAutomaticRetryCycles", 0, 20],
  ]) {
    if (
      !Number.isInteger(settings[name]) ||
      settings[name] < minimum ||
      settings[name] > maximum
    ) {
      throw new Error(
        `config.json: ${name} must be an integer from ${minimum} to ${maximum}.`,
      );
    }
  }
  new Intl.DateTimeFormat("en", { timeZone: settings.timeZone }).format();
  if (
    typeof settings.downloadFolder !== "string" ||
    !settings.downloadFolder.trim()
  ) {
    throw new Error("config.json: downloadFolder must name a folder.");
  }
  const stateFolder = path.join(dataRoot, demo ? ".demo" : ".local");
  const downloadFolder = demo
    ? path.join(stateFolder, "downloads")
    : path.resolve(dataRoot, settings.downloadFolder);
  fs.mkdirSync(stateFolder, { recursive: true });
  fs.mkdirSync(downloadFolder, { recursive: true });
  return {
    ...settings,
    dataRoot,
    port: demo ? settings.port + 1 : settings.port,
    stateFolder,
    downloadFolder,
    suggestedClientFolderRoot: !demo && settings.suggestClientFolders
      ? (userDownloads || userDownloadsFolder()) : null,
    ...(standalonePilot ? { standalonePilot: true } : {}),
    demo,
  };
}
