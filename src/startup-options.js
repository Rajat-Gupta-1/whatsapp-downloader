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
      "standalone-pilot": { type: "boolean" },
    },
    allowPositionals: false,
  });
  if (values["data-root"] !== undefined && !values["data-root"].trim())
    throw new Error("--data-root must name a writable local folder.");
  if (values["standalone-pilot"] && (values.demo || values["data-root"] || values["configure-startup"] || values.background))
    throw new Error("The standalone pilot uses its own data and startup options.");
  return {
    demo: values.demo,
    openBrowser: !values["standalone-pilot"] && !values["no-open"] && !values.background && !values["configure-startup"],
    background: values.background,
    configureStartup: values["configure-startup"],
    ...(values["standalone-pilot"] ? { standalonePilot: true } : {}),
    dataRoot: values["data-root"] === undefined
      ? undefined : path.resolve(values["data-root"]),
  };
}
