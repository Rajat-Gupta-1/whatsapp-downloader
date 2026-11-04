import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { projectFolder } from "../src/configuration.js";

const sdkVersion = "1.0.4314.35";
const sdkHash = "90778deb1b77e36292828b4b5833c9255c27533f40e0ddd55891ae718944edc4";
const output = path.join(projectFolder, ".build", "desktop-pilot");
fs.mkdirSync(output, { recursive: true });
const archive = path.join(output, `webview2-${sdkVersion}.nupkg`);
if (!fs.existsSync(archive)) {
  const result = await fetch(`https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/${sdkVersion}/microsoft.web.webview2.${sdkVersion}.nupkg`, { signal: AbortSignal.timeout(30000) });
  if (!result.ok) throw new Error("Could not download the Microsoft WebView2 SDK.");
  fs.writeFileSync(archive, Buffer.from(await result.arrayBuffer()), { flag: "wx" });
}
if (createHash("sha256").update(fs.readFileSync(archive)).digest("hex") !== sdkHash)
  throw new Error("WebView2 SDK checksum mismatch.");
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
execFileSync("powershell.exe", ["-NoProfile", "-Command",
  "$signature = Get-AuthenticodeSignature -LiteralPath $env:INBOX_DESKTOP_COMPILER; if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Microsoft') { exit 1 }",
], { env: { ...process.env, INBOX_DESKTOP_COMPILER: compiler }, stdio: "inherit" });
execFileSync(compiler, [
  "/nologo", "/target:winexe", "/platform:x64", "/reference:System.Windows.Forms.dll", "/reference:System.Drawing.dll",
  "/reference:" + path.join(output, "Microsoft.Web.WebView2.Core.dll"),
  "/reference:" + path.join(output, "Microsoft.Web.WebView2.WinForms.dll"),
  "/win32icon:" + path.join(projectFolder, "public", "logo.ico"),
  "/out:" + path.join(output, "DesktopWindow.exe"), path.join(projectFolder, "pilot", "DesktopWindow.cs"),
], { stdio: "inherit" });
console.log("Built " + path.join(output, "DesktopWindow.exe"));
