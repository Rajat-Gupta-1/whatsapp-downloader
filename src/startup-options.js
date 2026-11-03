import { parseArgs } from "node:util";
import path from "node:path";

export function readStartupOptions(argumentsList = process.argv.slice(2)) {
  const { values } = parseArgs({
    args: argumentsList,
    options: {
      demo: { type: "boolean", default: false },
      "no-open": { type: "boolean", default: false },
      "data-root": { type: "string" },
      background: { type: "boolean", default: false },
      "configure-startup": { type: "boolean", default: false },
    },
    allowPositionals: false,
  });
  if (values["data-root"] !== undefined && !values["data-root"].trim())
    throw new Error("--data-root must name a writable local folder.");
  return {
    demo: values.demo,
    openBrowser: !values["no-open"] && !values.background && !values["configure-startup"],
    background: values.background,
    configureStartup: values["configure-startup"],
    dataRoot: values["data-root"] === undefined
      ? undefined : path.resolve(values["data-root"]),
  };
}
