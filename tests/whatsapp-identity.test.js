import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import whatsapp from "whatsapp-web.js";
import { serializedIdentifier, normalizeMessageIdentity } from "../src/whatsapp/message-identity.js";
import { readGroupDescriptors, discoverGroups } from "../src/whatsapp/group-discovery.js";
import { WhatsAppConnection } from "../src/whatsapp/whatsapp-connection.js";

test("identifier normalization accepts both field names and rejects conflicts without inventing IDs", () => {
  assert.equal(serializedIdentifier({ _serialized: "known" }), "known");
  assert.equal(serializedIdentifier({ $1: "known" }), "known");
  assert.equal(serializedIdentifier({ id: "partial" }), undefined);
  assert.throws(() => serializedIdentifier({ _serialized: "one", $1: "two" }), /conflicting/);
});

test("detached messages retain full incoming/outgoing identities and media lookup uses the normalized ID", async () => {
  for (const fromMe of [false, true]) {
    const groupId = "111@g.us";
    const messageId = `${fromMe}_${groupId}_SAMPLE`;
    const rawId = Object.freeze({ fromMe, id: "SAMPLE", $1: messageId });
    const client = { pupPage: { async evaluate(callback, requestedId) {
      assert.equal(requestedId, messageId);
      return { data: "c2FtcGxl", mimetype: "image/png" };
    } } };
    const message = new whatsapp.Message(client, {
      id: rawId, type: "image", directPath: "/fixture", t: 100,
      from: { $1: fromMe ? "account@c.us" : groupId },
      to: { $1: fromMe ? groupId : "account@c.us" },
    });
    normalizeMessageIdentity(message);
    assert.equal(message.id._serialized, messageId);
    assert.equal(fromMe ? message.to : message.from, groupId);
    assert.equal(rawId._serialized, undefined);
    assert.equal((await message.downloadMedia()).data, "c2FtcGxl");
  }
});

test("group discovery reads only descriptors and selected history lookup does not serialize other chats", async () => {
  const groups = [
    { id: Object.freeze({ _serialized: "111@g.us", $1: {} }), formattedTitle: "First" },
    { id: Object.freeze({ $1: "222@g.us" }), formattedTitle: "Second" },
    { id: { _serialized: "333@c.us" }, formattedTitle: "Private" },
  ];
  for (const group of groups) Object.defineProperty(group, "lastReceivedKey", {
    get() { throw new Error("Must not inspect messages during discovery"); },
  });
  let listCalls = 0;
  const page = { async evaluate(callback, selectedId) {
    return vm.runInNewContext(`(${callback.toString()})(selectedId)`, {
      selectedId,
      window: { require(name) {
        if (name === "WAWebCollections") return { Chat: {
          getModelsArray() { listCalls++; return groups; },
          get(id) { return groups.find(group => serializedIdentifier(group.id) === id); },
        } };
        if (name === "WAWebWidFactory") return { createWid: id => id };
        throw new Error("Unexpected module");
      } },
    });
  } };
  assert.equal((await discoverGroups(page)).length, 2);
  const selected = await discoverGroups(page, "222@g.us");
  assert.equal(selected.length, 1);
  assert.equal(selected[0].groupId, "222@g.us");
  assert.equal(listCalls, 1);
  assert.equal(groups[1].id._serialized, undefined);
});

test("group discovery rejects mismatched, malformed and duplicate returned identities", async () => {
  for (const descriptors of [
    [{ groupId: "222@g.us", groupName: "Wrong" }],
    [{ groupId: "../unsafe", groupName: "Wrong" }],
    [{ groupId: "111@g.us", groupName: "One" }, { groupId: "111@g.us", groupName: "Two" }],
  ]) {
    await assert.rejects(discoverGroups({ evaluate: async () => descriptors }, "111@g.us"));
  }
});

test("adapter retains bounded public history calls and normalizes returned message IDs", async () => {
  const groupId = "111@g.us";
  const connection = new WhatsAppConnection({});
  connection.status.state = "ready";
  connection.client = { pupPage: { async evaluate(callback, ...args) {
    if (callback === readGroupDescriptors) {
      assert.equal(args[0], groupId);
      return [{ groupId, groupName: "Selected" }];
    }
    assert.equal(args[0], groupId);
    assert.equal(args[1].limit, 100);
    return [{ id: { $1: `false_${groupId}_SAMPLE`, fromMe: false, id: "SAMPLE" },
      from: groupId, to: "account@c.us", t: 50, type: "image", directPath: "/fixture" }];
  } } };
  const result = await connection.fetchHistory(groupId, { since: 100, through: 200, limit: 100 });
  assert.equal(result.boundaryReached, true);
  assert.equal(result.messages[0].id._serialized, `false_${groupId}_SAMPLE`);
});
