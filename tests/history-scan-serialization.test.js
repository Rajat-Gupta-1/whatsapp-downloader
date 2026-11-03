import test from "node:test";
import assert from "node:assert/strict";
import { WhatsAppConnection } from "../src/whatsapp/whatsapp-connection.js";

test("automatic and explicit history requests share a serial browser queue and a failure does not block the next", async () => {
  const connection = new WhatsAppConnection({});
  let active = 0;
  let maximum = 0;
  connection.readHistory = async groupId => {
    active++; maximum = Math.max(maximum, active);
    await new Promise(resolve => setImmediate(resolve)); active--;
    if (groupId === "bad") throw new Error("Fixture failure");
    return groupId;
  };
  const outcomes = await Promise.allSettled([
    connection.fetchHistory("first", {}), connection.fetchHistory("bad", {}), connection.fetchHistory("last", {}),
  ]);
  assert.equal(maximum, 1);
  assert.equal(outcomes[0].value, "first");
  assert.equal(outcomes[1].status, "rejected");
  assert.equal(outcomes[2].value, "last");
});
