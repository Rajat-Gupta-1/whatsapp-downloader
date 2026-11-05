import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { projectFolder } from "../src/configuration.js";

const sdkVersion = "1.0.4314.35";
const sdkHash = "90778deb1b77e36292828b4b5833c9255c27533f40e0ddd55891ae718944edc4";
const nodeRelease = "node-v24.22.2-win-x64";
const nodeArchiveHash = "ca1bff5d8ead13c9f2ea404a176db46bd430704d5b5113734049fa365e7799e2";
const output = path.join(projectFolder, ".build", "desktop-pilot");
fs.mkdirSync(output, { recursive: true });
execFileSync(process.execPath, [path.join(projectFolder, "scripts/packaging/build-app-icon.js")], { stdio: "inherit" });
async function prepareArchive(location, url, expectedHash) {
  if (!fs.existsSync(location)) {
    const result = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!result.ok) throw new Error("Could not download " + path.basename(location));
    const bytes = Buffer.from(await result.arrayBuffer());
    if (createHash("sha256").update(bytes).digest("hex") !== expectedHash)
      throw new Error("Download checksum mismatch: " + path.basename(location));
    fs.writeFileSync(location, bytes, { flag: "wx" });
  }
  if (createHash("sha256").update(fs.readFileSync(location)).digest("hex") !== expectedHash)
    throw new Error("Archive checksum mismatch: " + path.basename(location));
}

function verifyPublisher(executable, publisher) {
  execFileSync("powershell.exe", ["-NoProfile", "-Command",
    "$signature = Get-AuthenticodeSignature -LiteralPath $env:INBOX_PILOT_BINARY; if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch $env:INBOX_PILOT_PUBLISHER) { exit 1 }",
  ], { env: { ...process.env, INBOX_PILOT_BINARY: executable, INBOX_PILOT_PUBLISHER: publisher }, stdio: "inherit" });
}

const archive = path.join(output, `webview2-${sdkVersion}.nupkg`);
await prepareArchive(archive, `https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/${sdkVersion}/microsoft.web.webview2.${sdkVersion}.nupkg`, sdkHash);
const entries = [
  "lib/net462/Microsoft.Web.WebView2.Core.dll",
  "lib/net462/Microsoft.Web.WebView2.WinForms.dll",
  "runtimes/win-x64/native/WebView2Loader.dll",
  "LICENSE.txt", "NOTICE.txt",
];
for (const entry of entries) {
  const bytes = execFileSync("tar.exe", ["-xOf", archive, entry], { maxBuffer: 16 * 1024 * 1024 });
  fs.writeFileSync(path.join(output, path.basename(entry)), bytes);
}
const compiler = path.join(process.env.SystemRoot, "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe");
verifyPublisher(compiler, "Microsoft");
execFileSync(compiler, [
  "/nologo", "/target:winexe", "/platform:x64", "/reference:System.Windows.Forms.dll", "/reference:System.Drawing.dll",
  "/reference:" + path.join(output, "Microsoft.Web.WebView2.Core.dll"),
  "/reference:" + path.join(output, "Microsoft.Web.WebView2.WinForms.dll"),
  "/win32icon:" + path.join(projectFolder, "public", "logo.ico"),
  "/out:" + path.join(output, "DesktopWindow.exe"), path.join(projectFolder, "pilot", "DesktopWindow.cs"),
], { stdio: "inherit" });
execFileSync(compiler, [
  "/nologo", "/target:winexe", "/platform:x64", "/reference:System.Windows.Forms.dll",
  "/win32icon:" + path.join(projectFolder, "public", "logo.ico"),
  "/out:" + path.join(output, "StandaloneLauncher.exe"), path.join(projectFolder, "pilot", "StandaloneLauncher.cs"),
], { stdio: "inherit" });
execFileSync(compiler, [
  "/nologo", "/target:exe", "/out:" + path.join(output, "WindowsStartupEntry.exe"),
  path.join(projectFolder, "installer", "WindowsStartupEntry.cs"),
], { stdio: "inherit" });
const runtimeCache = path.join(projectFolder, ".build", "cache");
fs.mkdirSync(runtimeCache, { recursive: true });
const nodeArchive = path.join(runtimeCache, nodeRelease + ".zip");
await prepareArchive(nodeArchive, `https://nodejs.org/dist/v24.22.2/${nodeRelease}.zip`, nodeArchiveHash);
const runtime = path.join(output, "runtime");
fs.mkdirSync(runtime, { recursive: true });
const node = path.join(runtime, "node.exe");
const stagedNode = path.join(runtime, "node-staged.exe");
try {
  fs.writeFileSync(stagedNode, execFileSync("tar.exe", ["-xOf", nodeArchive, nodeRelease + "/node.exe"], { maxBuffer: 128 * 1024 * 1024 }));
  verifyPublisher(stagedNode, "OpenJS|Node.js");
  fs.writeFileSync(path.join(runtime, "LICENSE.txt"), execFileSync("tar.exe", ["-xOf", nodeArchive, nodeRelease + "/LICENSE"]));
  const existingHash = fs.existsSync(node) ? createHash("sha256").update(fs.readFileSync(node)).digest("hex") : null;
  const stagedHash = createHash("sha256").update(fs.readFileSync(stagedNode)).digest("hex");
  if (existingHash !== stagedHash) fs.renameSync(stagedNode, node);
} finally {
  if (fs.existsSync(stagedNode)) fs.unlinkSync(stagedNode);
}
console.log("Built " + path.join(output, "DesktopWindow.exe"));
