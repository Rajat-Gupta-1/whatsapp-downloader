import fs from "node:fs";
import path from "node:path";

export function installedBrowsers({ environment = process.env, exists = fs.existsSync } = {}) {
  const inFolder = (folder, relative) => folder ? path.join(folder, relative) : null;
  const candidates = [
    { id: "chrome", label: "Google Chrome", paths: [
      inFolder(environment.PROGRAMFILES, "Google/Chrome/Application/chrome.exe"),
      inFolder(environment["PROGRAMFILES(X86)"], "Google/Chrome/Application/chrome.exe"),
      inFolder(environment.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
      "/usr/bin/google-chrome", "/usr/bin/chromium",
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ] },
    { id: "edge", label: "Microsoft Edge", paths: [
      inFolder(environment["PROGRAMFILES(X86)"], "Microsoft/Edge/Application/msedge.exe"),
      inFolder(environment.PROGRAMFILES, "Microsoft/Edge/Application/msedge.exe"),
      inFolder(environment.LOCALAPPDATA, "Microsoft/Edge/Application/msedge.exe"),
    ] },
  ];
  return candidates.flatMap(browser => {
    const executablePath = browser.paths.find(candidate => candidate && exists(candidate));
    return executablePath ? [{ id: browser.id, label: browser.label, executablePath }] : [];
  });
}

export function findBrowser(configuredPath = "", options = {}) {
  const environment = options.environment || process.env;
  const exists = options.exists || fs.existsSync;
  if (configuredPath) {
    if (exists(configuredPath)) return configuredPath;
    throw new Error("The configured browser was not found. Choose an installed browser in the connection panel.");
  }
  if (environment.WHATSAPP_BROWSER_PATH && exists(environment.WHATSAPP_BROWSER_PATH))
    return environment.WHATSAPP_BROWSER_PATH;
  const [browser] = installedBrowsers({ environment, exists });
  if (!browser)
    throw new Error("Google Chrome or Microsoft Edge was not found. Install one, then retry Connect WhatsApp.");
  return browser.executablePath;
}
