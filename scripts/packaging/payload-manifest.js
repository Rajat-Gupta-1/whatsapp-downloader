import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const allowedRoots = new Set([
  "src", "public", "config", "runtime", "node_modules", "package.json",
  "Start Inbox.cmd", "Try Demo.cmd", "INSTALLATION.txt", "InboxLauncher.exe",
  "THIRD_PARTY_NOTICES.json", "BUILD_MANIFEST.json",
]);
const privateFolders = new Set([
  ".local", ".demo", "downloads", "test-results",
  ".wwebjs_auth", ".wwebjs_cache",
]);

export function inspectPayload(root, { desktopPilot = false } = {}) {
  const rootAllowlist = new Set(allowedRoots);
  if (desktopPilot) {
    rootAllowlist.add("pilot");
    rootAllowlist.add("StandaloneLauncher.exe");
  }
  const files = [];
  function visit(folder) {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const absolute = path.join(folder, entry.name);
      const relative = path.relative(root, absolute).replaceAll(path.sep, "/");
      const parts = relative.split("/");
      if (!rootAllowlist.has(parts[0]))
        throw new Error(`Unexpected distribution entry: ${relative}`);
      // Chromium's protocol dependency contains a source-code module named
      // session; that is not a browser profile. Actual profile artifacts and
      // application session folders are forbidden even in an otherwise valid tree.
      if (parts.some((part) => privateFolders.has(part.toLowerCase())) ||
          (parts[0] !== "node_modules" && parts.includes("session")) ||
          /\.(sqlite(?:-wal|-shm)?|log)$/i.test(entry.name) ||
          [".env", "Cookies", "Login Data", "Local State", "DevToolsActivePort"].includes(entry.name))
        throw new Error(`Private operational data cannot be packaged: ${relative}`);
      const status = fs.lstatSync(absolute);
      if (status.isSymbolicLink())
        throw new Error(`Distribution must not contain links: ${relative}`);
      if (status.isDirectory()) visit(absolute);
      else {
        if (!status.isFile()) throw new Error(`Unexpected file type: ${relative}`);
        if ((parts[0] === "config" && relative !== "config/default-settings.json") ||
            (parts[0] === "src" && !relative.endsWith(".js")) ||
            (parts[0] === "public" && !["public/index.html", "public/app.js", "public/control-panel.js", "public/styles.css", "public/activity.html", "public/activity.js", "public/logo.svg", "public/logo.ico", "public/team-guide.html", "public/date-range-calendar.js", "public/searchable-group-picker.js"].includes(relative)) ||
            (parts[0] === "pilot" && !["pilot/attachment-index.js", "pilot/baileys-connection.js", "pilot/protocol-version.js", "pilot/launch.js", "pilot/package.json"].includes(relative)) ||
            (parts[0] === "runtime" && !["runtime/node.exe", "runtime/LICENSE.txt", "runtime/ClientFolderPicker.exe", "runtime/WindowsStartupEntry.exe", "runtime/AppBrowserRecovery.exe",
              ...(desktopPilot ? ["runtime/DesktopWindow.exe", "runtime/Microsoft.Web.WebView2.Core.dll", "runtime/Microsoft.Web.WebView2.WinForms.dll", "runtime/WebView2Loader.dll", "runtime/WebView2-LICENSE.txt", "runtime/WebView2-NOTICE.txt"] : [])].includes(relative)))
          throw new Error(`Unexpected program/configuration file: ${relative}`);
        if (relative !== "BUILD_MANIFEST.json") files.push({
          path: relative,
          bytes: status.size,
          sha256: createHash("sha256").update(fs.readFileSync(absolute)).digest("hex"),
        });
      }
    }
  }
  visit(root);
  for (const required of ["src/main.js", "public/index.html", "config/default-settings.json",
    "runtime/node.exe", "runtime/LICENSE.txt", ...(desktopPilot ? ["StandaloneLauncher.exe", "runtime/DesktopWindow.exe", "pilot/baileys-connection.js", "node_modules/@whiskeysockets/baileys/package.json"] : ["node_modules/whatsapp-web.js/package.json"])])
    if (!files.some((file) => file.path === required))
      throw new Error(`Required distribution file missing: ${required}`);
  const defaults = JSON.parse(fs.readFileSync(path.join(root, "config/default-settings.json"), "utf8"));
  if (defaults.downloadFolder !== "downloads" || defaults.browserExecutable !== "")
    throw new Error("Distribution defaults contain a machine-specific path.");
  return files.sort((first, second) => first.path.localeCompare(second.path));
}

export function writePayloadManifest(root, options) {
  const files = inspectPayload(root, options);
  const packages = files.filter((file) => file.path.startsWith("node_modules/") &&
    file.path.endsWith("/package.json")).map((file) => {
      const metadata = JSON.parse(fs.readFileSync(path.join(root, file.path), "utf8"));
      return { name: metadata.name, version: metadata.version, license: metadata.license,
        location: path.dirname(file.path).replaceAll("\\", "/") };
    }).filter((item) => item.name && item.version);
  fs.writeFileSync(path.join(root, "THIRD_PARTY_NOTICES.json"),
    JSON.stringify({ notice: "Vendor license files are retained at the package locations below.", packages }, null, 2));
  const manifest = { createdAt: new Date().toISOString(), files: inspectPayload(root, options) };
  fs.writeFileSync(path.join(root, "BUILD_MANIFEST.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const root = path.resolve(process.argv[2] ?? "");
  const manifest = writePayloadManifest(root);
  console.log(`Distribution payload verified: ${manifest.files.length} files; no operational folders or links.`);
}
