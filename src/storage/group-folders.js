import fs from "node:fs";
import path from "node:path";

export function groupDestination(group, configuration) {
  return group.destinationPath || path.resolve(configuration.downloadFolder, group.folderName);
}

export function folderKey(folder) {
  const resolved = path.resolve(folder);
  let ancestor = resolved;
  while (!fs.existsSync(ancestor) && path.dirname(ancestor) !== ancestor)
    ancestor = path.dirname(ancestor);
  const canonical = fs.realpathSync.native(ancestor);
  return path.resolve(canonical, path.relative(ancestor, resolved)).toLowerCase();
}

export function foldersOverlap(first, second) {
  const a = folderKey(first);
  const b = folderKey(second);
  return a === b || a.startsWith(b + path.sep) || b.startsWith(a + path.sep);
}

export function inspectFolder(folder, { mustExist = true } = {}) {
  if (typeof folder !== "string" || !path.isAbsolute(folder.trim()))
    throw new Error("Enter an absolute folder path or use Browse.");
  const resolved = path.resolve(folder.trim());
  if (resolved === path.parse(resolved).root)
    throw new Error("Choose a client folder, not an entire drive.");
  let current = path.parse(resolved).root;
  for (const component of path.relative(current, resolved).split(path.sep)) {
    current = path.join(current, component);
    try {
      const entry = fs.lstatSync(current);
      if (entry.isSymbolicLink() || !entry.isDirectory())
        throw new Error("Client folders cannot contain links, junctions or non-folder components.");
    } catch (error) {
      if (error.code === "ENOENT" && !mustExist) return resolved;
      if (error.code === "ENOENT") throw new Error("Select an existing client folder.");
      throw error;
    }
  }
  return fs.realpathSync.native(resolved);
}

export function validateGroupDestination(folder, groupId, store, configuration, publicFolder, { mustExist = true } = {}) {
  const selected = inspectFolder(folder, { mustExist });
  if (configuration.standalonePilot) {
    const root = folderKey(configuration.downloadFolder);
    if (!folderKey(selected).startsWith(root + path.sep))
      throw new Error("Choose a client folder inside the pilot's Downloads folder.");
  }
  const dataRoot = configuration.stateFolder ? path.dirname(configuration.stateFolder) : null;
  const programRoot = path.dirname(publicFolder);
  // Attachments come from other group members. Start Menu folders include Startup,
  // where Windows runs any saved script or shortcut at the next sign-in.
  const startMenuFolders = [process.env.APPDATA, process.env.ProgramData].filter(Boolean)
    .map((root) => path.join(root, "Microsoft", "Windows", "Start Menu"));
  const protectedFolders = [
    ...[process.env.SystemRoot, process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"]].filter(Boolean),
    ...startMenuFolders,
    ...(dataRoot ? [path.join(dataRoot, ".local"), path.join(dataRoot, ".demo")] : []),
    ...["src", "public", "runtime", "node_modules", "config", "scripts", "installer", ".build", "dist"]
      .map((name) => path.join(programRoot, name)),
  ];
  if (protectedFolders.some((protectedPath) => foldersOverlap(selected, protectedPath)))
    throw new Error("Choose a client folder outside application, session and system data folders.");
  const owned = store.folderAssignments().concat(store.listGroups({ includeUnlinked: true }).map((group) => ({
    groupId: group.groupId, folderPath: groupDestination(group, configuration),
  })));
  if (owned.some((entry) => entry.groupId !== groupId && foldersOverlap(selected, entry.folderPath)))
    throw new Error("This folder overlaps a current or previous folder owned by another group.");
  return selected;
}
