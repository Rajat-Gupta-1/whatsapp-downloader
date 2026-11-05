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
      "startup-fixture-key": { type: "string" },
    },
    allowPositionals: false,
  });
  if (values["data-root"] !== undefined && !values["data-root"].trim())
    throw new Error("--data-root must name a writable local folder.");
  if (values["standalone-pilot"] && (values.demo || values["data-root"]))
    throw new Error("The standalone pilot uses its own data and startup options.");
  if (values["startup-fixture-key"] && (!values["standalone-pilot"] ||
      !/^Software\\ClientInvoiceInboxTests\\Startup-[a-f\d-]{36}$/i.test(values["startup-fixture-key"])))
    throw new Error("Only a disposable standalone startup fixture is supported.");
  return {
    demo: values.demo,
    openBrowser: !values["standalone-pilot"] && !values["no-open"] && !values.background && !values["configure-startup"],
    background: values.background,
    configureStartup: values["configure-startup"],
    ...(values["standalone-pilot"] ? { standalonePilot: true } : {}),
    ...(values["startup-fixture-key"] ? { startupFixtureKey: values["startup-fixture-key"] } : {}),
    dataRoot: values["data-root"] === undefined
      ? undefined : path.resolve(values["data-root"]),
  };
}
