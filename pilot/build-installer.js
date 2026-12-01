import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { projectFolder } from "../src/configuration.js";
import { prepareFolderPicker } from "../src/server/folder-chooser.js";
import { writePayloadManifest } from "../scripts/packaging/payload-manifest.js";

const verifyOnly = process.argv[2] === "--verification";
const both = process.argv[2] === "--both";
if (process.argv.length > 3 || process.argv[2] && !verifyOnly && !both) throw new Error("Unknown build option.");
const output = path.join(projectFolder, verifyOnly ? ".build/verification-installers" : "dist");
const staging = path.join(projectFolder, ".build", "desktop-distribution-" + randomUUID());
const payload = path.join(staging, "payload");
const desktop = path.join(projectFolder, ".build", "desktop-pilot");
fs.mkdirSync(payload, { recursive: true });
fs.mkdirSync(output, { recursive: true });
execFileSync(process.execPath, [path.join(projectFolder, "pilot/build-desktop.js")], { stdio: "inherit" });
for (const name of ["src", "public"]) fs.cpSync(path.join(projectFolder, name), path.join(payload, name), { recursive: true });
fs.mkdirSync(path.join(payload, "pilot"));
for (const name of ["attachment-index.js", "baileys-connection.js", "protocol-version.js", "launch.js", "package.json"])
  fs.copyFileSync(path.join(projectFolder, "pilot", name), path.join(payload, "pilot", name));
for (const [source, destination] of [
  ["pilot/package.json", "package.json"], ["pilot/pnpm-lock.yaml", "pnpm-lock.yaml"],
  ["config/default-settings.json", "config/default-settings.json"],
  ["pilot/INSTALLATION.txt", "INSTALLATION.txt"],
]) {
  fs.mkdirSync(path.dirname(path.join(payload, destination)), { recursive: true });
  fs.copyFileSync(path.join(projectFolder, source), path.join(payload, destination));
}
const runtime = path.join(payload, "runtime");
fs.cpSync(path.join(desktop, "runtime"), runtime, { recursive: true });
for (const name of ["DesktopWindow.exe", "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll",
  "WebView2Loader.dll", "WindowsStartupEntry.exe"])
  fs.copyFileSync(path.join(desktop, name), path.join(runtime, name));
for (const name of ["LICENSE", "NOTICE"])
  fs.copyFileSync(path.join(desktop, name + ".txt"), path.join(runtime, "WebView2-" + name + ".txt"));
fs.copyFileSync(path.join(desktop, "StandaloneLauncher.exe"), path.join(payload, "StandaloneLauncher.exe"));
fs.writeFileSync(path.join(payload, ".npmrc"), "node-linker=hoisted\npackage-import-method=copy\nignore-scripts=true\n");
// The working directory supplies the generated path without putting it in a shell command.
execFileSync(process.env.ComSpec || "cmd.exe", ["/d", "/v:off", "/c", "pnpm install --ignore-workspace --frozen-lockfile --prod --ignore-scripts --node-linker=hoisted --package-import-method=copy"], {
  cwd: payload, stdio: "inherit", env: { ...process.env, PATH: runtime + path.delimiter + process.env.PATH },
});
for (const name of [".npmrc", "pnpm-lock.yaml", "node_modules/.modules.yaml", "node_modules/.pnpm-workspace-state-v1.json", "node_modules/.package-map.json"])
  fs.rmSync(path.join(payload, name), { force: true });
await prepareFolderPicker({}, { outputExecutable: path.join(runtime, "ClientFolderPicker.exe"), rebuild: true });
const manifest = writePayloadManifest(payload, { desktopPilot: true });
const compiler = path.join(projectFolder, ".build/tools/inno-7.1.1/ISCC.exe");
execFileSync("powershell.exe", ["-NoProfile", "-Command",
  "$signature = Get-AuthenticodeSignature -LiteralPath $env:INBOX_PILOT_COMPILER; if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Pyrsys|Jordan Russell') { exit 1 }",
], { windowsHide: true, stdio: "inherit", env: { ...process.env, INBOX_PILOT_COMPILER: compiler } });
const version = JSON.parse(fs.readFileSync(path.join(payload, "package.json"), "utf8")).version;
for (const verificationOnly of both ? [true, false] : [verifyOnly]) {
  const destination = path.join(projectFolder, verificationOnly ? ".build/verification-installers" : "dist");
  fs.mkdirSync(destination, { recursive: true });
  execFileSync(compiler, ["/Q", "/DDesktopPilotBuild", ...(verificationOnly ? ["/DVerificationBuild"] : []),
    "/DPayloadDirectory=" + payload, "/DOutputDirectory=" + destination, "/DAppVersion=" + version,
    path.join(projectFolder, "installer/client-invoice-inbox.iss"),
  ], { stdio: "inherit" });
  const installer = path.join(destination, "WhatsappDownloader-Desktop-Setup-" + version + "-x64" + (verificationOnly ? "-verification" : "") + ".exe");
  const hash = createHash("sha256").update(fs.readFileSync(installer)).digest("hex");
  fs.writeFileSync(installer + ".sha256", hash + "  " + path.basename(installer) + "\n");
  const report = { installer, sha256: hash, payload, payloadFiles: manifest.files.length, version, signed: false, verificationOnly };
  fs.writeFileSync(path.join(destination, "desktop-pilot-build.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report));
}
