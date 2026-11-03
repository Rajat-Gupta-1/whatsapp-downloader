import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function markdownFiles(folder) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(folder, entry.name);
    return entry.isDirectory()
      ? markdownFiles(entryPath)
      : entry.name.endsWith(".md")
        ? [entryPath]
        : [];
  });
}
const files = ["AGENTS.md", "TASKS.md", "CHANGELOG.md", "README.md"]
  .map((name) => path.join(root, name))
  .concat(markdownFiles(path.join(root, "docs")));
const problems = [];
for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  for (const match of source.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const link = match[1].replace(/^<|>$/g, "");
    if (/^[a-z]+:|^#/i.test(link)) continue;
    const destination = path.resolve(
      path.dirname(file),
      decodeURIComponent(link.split("#")[0]),
    );
    if (!fs.existsSync(destination))
      problems.push(`${path.relative(root, file)}: missing link ${link}`);
  }
}
const product = fs.readFileSync(path.join(root, "docs/01_PRD.md"), "utf8");
const matrix = fs.readFileSync(
  path.join(root, "docs/07_TRACEABILITY_MATRIX.md"),
  "utf8",
);
const requirementIds = [
  ...product.matchAll(/^\|\s*(PRD-(?:FR|NFR|BR|SEC)-\d{3})\s*\|/gm),
].map((match) => match[1]);
if (new Set(requirementIds).size !== requirementIds.length)
  problems.push("Duplicate PRD requirement IDs.");
if (!requirementIds.length) problems.push("No requirement definitions found.");
for (const id of requirementIds)
  if (!new RegExp(`\\|\\s*${id}\\s*\\|`).test(matrix))
    problems.push(`Missing traceability row: ${id}`);
const tasks = fs.readFileSync(path.join(root, "TASKS.md"), "utf8");
const taskIds = [...tasks.matchAll(/^### (TASK-\d{3}) /gm)].map(
  (match) => match[1],
);
const allowedStatuses =
  "NOT STARTED|READY|IN PROGRESS|BLOCKED|IN REVIEW|TESTING|COMPLETED";
for (const id of taskIds)
  if (
    !new RegExp(
      `^\\|\\s*${id}\\s*\\|.*\\|\\s*(${allowedStatuses})\\s*\\|`,
      "m",
    ).test(tasks)
  )
    problems.push(`Task lacks valid roadmap status: ${id}`);
const taskSet = new Set(taskIds);
const workflowSource = fs.readFileSync(
  path.join(root, "docs/04_WORKFLOW.md"),
  "utf8",
);
const workflowSet = new Set(
  [...workflowSource.matchAll(/^## (WF-\d{3}):/gm)].map((match) => match[1]),
);
const requirementSet = new Set(requirementIds);
const dependencies = new Map();
for (const line of tasks.split("\n")) {
  const cells = line.split("|").map((cell) => cell.trim());
  if (!taskSet.has(cells[1])) continue;
  const linked = (cells[6].match(/\d{3}/g) ?? []).map(
    (number) => `TASK-${number}`,
  );
  for (const dependency of linked)
    if (!taskSet.has(dependency))
      problems.push(`Unknown dependency ${dependency}.`);
  dependencies.set(cells[1], linked);
}
function visit(task, active = new Set(), visited = new Set()) {
  if (active.has(task)) {
    problems.push(`Task dependency cycle at ${task}.`);
    return;
  }
  if (visited.has(task)) return;
  active.add(task);
  for (const dependency of dependencies.get(task) ?? [])
    visit(dependency, active, visited);
  active.delete(task);
  visited.add(task);
}
for (const id of taskIds) visit(id);
for (const file of files) {
  const content = fs.readFileSync(file, "utf8");
  for (const id of content.match(/TASK-\d{3}/g) ?? []) {
    if (!taskSet.has(id))
      problems.push(`Unknown task ${id} in ${path.relative(root, file)}`);
  }
  for (const id of content.match(/WF-\d{3}/g) ?? [])
    if (!workflowSet.has(id))
      problems.push(`Unknown workflow ${id} in ${path.relative(root, file)}`);
  for (const id of content.match(/PRD-(?:FR|NFR|BR|SEC)-\d{3}/g) ?? [])
    if (!requirementSet.has(id))
      problems.push(
        `Unknown requirement ${id} in ${path.relative(root, file)}`,
      );
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    `Documentation checks passed: ${files.length} Markdown files, ${requirementIds.length} requirements, ${taskIds.length} tasks. Manual consistency review still required.`,
  );
