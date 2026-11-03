import test from "node:test";
import assert from "node:assert/strict";
import { WhatsAppConnection } from "../src/whatsapp/whatsapp-connection.js";
import { EventEmitter } from "node:events";

test("stopping closes the browser even when the library's legacy connection check is absent", async () => {
  const connection = new WhatsAppConnection({});
  const actions = [];
  connection.client = {
    pupBrowser: {
      async close() {
        actions.push("browser closed");
      },
    },
    async destroy() {
      actions.push("authentication released");
    },
  };
  connection.connectionTask = Promise.resolve();
  await connection.stop();
  assert.deepEqual(actions, ["browser closed", "authentication released"]);
  assert.equal(connection.closed, true);
  assert.equal(connection.status.state, "disconnected");
});

test("Stop before linking or connecting completes without leaving an initialization pending", async () => {
  const empty = new WhatsAppConnection({}); await empty.stop(); assert.equal(empty.client, null);
  let started;
  const initializing = new Promise(resolve => { started = resolve; });
  let aborts = 0;
  const connection = new WhatsAppConnection({ stateFolder: "unused-fixture", browserExecutable: process.execPath }, {
    recoverBrowser: async () => {}, closeTimeoutMilliseconds: 50,
    createClient(options) {
      const client = new EventEmitter(); client.options = options;
      client.destroy = async () => {};
      client.initialize = () => new Promise((resolve, reject) => {
        started(); options.puppeteer.signal.addEventListener("abort", () => { aborts++; reject(new Error("Cancelled fixture launch")); }, { once: true });
      });
      return client;
    },
  });
  const connecting = connection.connect(); await initializing;
  await connection.stop(); await connecting;
  assert.equal(aborts, 1); assert.equal(connection.client, null); assert.equal(connection.status.state, "disconnected");
});

test("failed initialization closes its owned browser before retry and never logs out the account", async () => {
  let closes = 0, destroys = 0, launches = 0;
  const connection = new WhatsAppConnection({ stateFolder: "unused-fixture", browserExecutable: process.execPath }, {
    recoverBrowser: async () => {}, closeTimeoutMilliseconds: 50,
    createClient(options) {
      launches++;
      const client = new EventEmitter(); client.options = options;
      client.pupBrowser = { async close() { closes++; }, on() {} };
      client.destroy = async () => { destroys++; };
      client.initialize = async () => { throw new Error("Fixture navigation failure"); };
      return client;
    },
  });
  await connection.connect(); assert.equal(connection.status.state, "error"); assert.equal(connection.client, null);
  await connection.connect(); await connection.stop();
  assert.equal(launches, 2); assert.equal(closes, 2); assert.equal(destroys, 2);
});
